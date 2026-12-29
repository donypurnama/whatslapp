import { prisma } from "@/lib/prisma";
import { createHash, randomBytes } from "node:crypto";

export function hashRateLimitKey(namespace: string, value: string) {
  const hash = createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");

  return `${namespace}:${hash}`;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const now = new Date();
  const windowMs = windowSeconds * 1000;
  const cutoff = new Date(now.getTime() - windowMs);
  const expiresAt = new Date(now.getTime() + windowMs);
  const id = randomBytes(15).toString("hex");

  await prisma.$executeRaw`
    INSERT INTO \`RateLimit\`
      (\`id\`, \`key\`, \`count\`, \`windowStart\`, \`expiresAt\`, \`createdAt\`, \`updatedAt\`)
    VALUES
      (${id}, ${key}, 1, ${now}, ${expiresAt}, ${now}, ${now})
    ON DUPLICATE KEY UPDATE
      \`count\` = IF(\`windowStart\` <= ${cutoff}, 1, \`count\` + 1),
      \`expiresAt\` = IF(\`windowStart\` <= ${cutoff}, ${expiresAt}, \`expiresAt\`),
      \`windowStart\` = IF(\`windowStart\` <= ${cutoff}, ${now}, \`windowStart\`),
      \`updatedAt\` = ${now}
  `;

  const record = await prisma.rateLimit.findUnique({
    where: { key },
    select: {
      count: true,
      windowStart: true,
    },
  });

  if (!record) {
    throw new Error("Rate limit record could not be read.");
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil(
      (record.windowStart.getTime() + windowMs - Date.now()) / 1000,
    ),
  );

  return {
    allowed: record.count <= limit,
    remaining: Math.max(0, limit - record.count),
    retryAfterSeconds,
  };
}

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  const result = await prisma.rateLimit.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });

  console.log(
    `[${new Date().toISOString()}] Rate limit cleanup: ${result.count} expired records deleted.`,
  );
} catch (error) {
  console.error("Rate limit cleanup failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

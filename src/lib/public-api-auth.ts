import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, hashRateLimitKey } from "@/lib/rate-limit";
import { isInstanceAllowedByApiKey } from "@/lib/connect-protocol";

export type PublicApiKey = {
  id: string;
  accountId: string;
  instanceId: string | null;
  rateHeaders: HeadersInit;
};

export async function authenticatePublicApi(
  request: NextRequest,
  scope: string,
  instanceId?: string,
): Promise<{ key: PublicApiKey; error?: never } | { key?: never; error: NextResponse }> {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token?.startsWith("whl_live_")) {
    return { error: NextResponse.json({ success: false, error: "API Key tidak valid atau tidak tersedia." }, { status: 401 }) };
  }
  const keyHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.apiKey.findUnique({
    where: { keyHash },
    select: { id: true, accountId: true, instanceId: true, scopes: true, expiresAt: true, revokedAt: true, account: { select: { status: true } } },
  });
  if (!record || record.revokedAt || (record.expiresAt && record.expiresAt <= new Date())) {
    return { error: NextResponse.json({ success: false, error: "API Key tidak valid atau sudah dicabut." }, { status: 401 }) };
  }
  if (record.account.status !== "ACTIVE") {
    return { error: NextResponse.json({ success: false, error: "Account sedang tidak aktif." }, { status: 403 }) };
  }
  if (!Array.isArray(record.scopes) || !record.scopes.includes(scope)) {
    return { error: NextResponse.json({ success: false, error: `API Key tidak memiliki izin ${scope}.` }, { status: 403 }) };
  }
  if (instanceId && !isInstanceAllowedByApiKey(record.instanceId, instanceId)) {
    return { error: NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404 }) };
  }

  const limits: Array<[string, number]> = [
    [hashRateLimitKey("api-key", record.id), 30],
    [hashRateLimitKey("api-account", record.accountId), 60],
    ...(instanceId ? [[hashRateLimitKey("api-instance", instanceId), Number(process.env.INSTANCE_RATE_LIMIT ?? 20)] as [string, number]] : []),
  ];
  const results = await Promise.all(limits.map(([key, limit]) => consumeRateLimit(key, limit, 60)));
  const blocked = results.find((result) => !result.allowed);
  const rateHeaders = {
    "X-RateLimit-Limit": String(Math.min(...limits.map(([, limit]) => limit))),
    "X-RateLimit-Remaining": String(Math.min(...results.map((result) => result.remaining))),
    "X-RateLimit-Reset": String(Math.ceil(Date.now() / 1000) + Math.max(...results.map((result) => result.retryAfterSeconds))),
  };
  if (blocked) {
    return { error: NextResponse.json({ success: false, error: "Terlalu banyak permintaan." }, { status: 429, headers: { ...rateHeaders, "Retry-After": String(blocked.retryAfterSeconds) } }) };
  }
  await prisma.apiKey.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } });
  return { key: { id: record.id, accountId: record.accountId, instanceId: record.instanceId, rateHeaders } };
}

export function isSafeWebhookUrl(value: string) {
  try {
    const url = new URL(value);
    const localhost = url.hostname === "localhost" || url.hostname.endsWith(".localhost");
    if (url.username || url.password || url.hash) return false;
    if (url.protocol === "https:") return !url.port || url.port === "443";
    return process.env.NODE_ENV !== "production" && localhost && url.protocol === "http:";
  } catch {
    return false;
  }
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

import { createHash } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, hashRateLimitKey } from "@/lib/rate-limit";
import { classifyIdempotencyRecord } from "@/lib/connect-protocol";
import {
  GatewayApiError,
  sendGatewayMessage,
} from "@/lib/gateway-client";
import { emitInstanceWebhook } from "@/lib/webhook-delivery";


const API_PATH = "/api/v1/messages/send";

function jsonError(status: number, error: string) {
  return NextResponse.json(
    { success: false, error },
    { status },
  );
}

async function writeRequestLog(data: {
  accountId: string;
  apiKeyId: string;
  instanceId: string | null;
  statusCode: number;
  durationMs: number;
  request: NextRequest;
}) {
  try {
    const forwardedFor = data.request.headers.get("x-forwarded-for");
    const ipAddress =
      data.request.headers.get("x-real-ip") ||
      forwardedFor?.split(",")[0]?.trim() ||
      null;

    await prisma.apiRequestLog.create({
      data: {
        accountId: data.accountId,
        apiKeyId: data.apiKeyId,
        instanceId: data.instanceId,
        method: "POST",
        path: API_PATH,
        statusCode: data.statusCode,
        ipAddress: ipAddress?.slice(0, 45) ?? null,
        userAgent: data.request.headers.get("user-agent"),
        durationMs: data.durationMs,
      },
    });
  } catch (error) {
    console.error("API request log gagal disimpan:", error);
  }
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();

  let accountId: string | null = null;
  let apiKeyId: string | null = null;
  let instanceId: string | null = null;
  let statusCode = 500;
  let rateHeaders: HeadersInit | undefined;

  try {
    // 1. Validasi Bearer token.
    const authorization = request.headers.get("authorization");
    const bearerMatch = authorization?.match(/^Bearer\s+(\S+)$/i);
    const secret = bearerMatch?.[1];

    if (!secret || !secret.startsWith("whl_live_")) {
      statusCode = 401;
      return jsonError(401, "API Key tidak valid atau tidak tersedia.");
    }

    // 2. Cocokkan SHA-256 hash dengan API Key di database.
    const keyHash = createHash("sha256")
      .update(secret)
      .digest("hex");

    const apiKey = await prisma.apiKey.findUnique({
      where: { keyHash },
      select: {
        id: true,
        accountId: true,
        scopes: true,
        instanceId: true,
        expiresAt: true,
        revokedAt: true,
        account: {
          select: { status: true },
        },
      },
    });

    if (!apiKey || apiKey.revokedAt) {
      statusCode = 401;
      return jsonError(401, "API Key tidak valid atau sudah dicabut.");
    }

    accountId = apiKey.accountId;
    apiKeyId = apiKey.id;

    if (apiKey.expiresAt && apiKey.expiresAt <= new Date()) {
      statusCode = 401;
      return jsonError(401, "API Key sudah kedaluwarsa.");
    }

    if (apiKey.account.status !== "ACTIVE") {
      statusCode = 403;
      return jsonError(403, "Account sedang tidak aktif.");
    }

    // 3. Periksa scope.
    const scopes = Array.isArray(apiKey.scopes)
      ? apiKey.scopes
      : [];

    if (!scopes.includes("messages:send")) {
      statusCode = 403;
      return jsonError(403, "API Key tidak memiliki izin messages:send.");
    }

    const keyRate = await consumeRateLimit(hashRateLimitKey("api-key", apiKey.id), 30, 60);
    const accountRate = await consumeRateLimit(hashRateLimitKey("api-account", apiKey.accountId), 60, 60);
    const rateBlocked = !keyRate.allowed ? keyRate : !accountRate.allowed ? accountRate : null;
    rateHeaders = {
      "X-RateLimit-Limit": String(!keyRate.allowed || keyRate.remaining < accountRate.remaining ? 30 : 60),
      "X-RateLimit-Remaining": String(Math.min(keyRate.remaining, accountRate.remaining)),
      "X-RateLimit-Reset": String(Math.ceil(Date.now() / 1000) + Math.max(keyRate.retryAfterSeconds, accountRate.retryAfterSeconds)),
    };
    if (rateBlocked) {
      statusCode = 429;
      return NextResponse.json({ success: false, error: "Terlalu banyak permintaan." }, { status: 429, headers: { ...rateHeaders, "Retry-After": String(rateBlocked.retryAfterSeconds) } });
    }

    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    // 4. Validasi Content-Type dan JSON.
    if (!request.headers.get("content-type")?.includes("application/json")) {
      statusCode = 415;
      return jsonError(415, "Content-Type harus application/json.");
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      statusCode = 400;
      return jsonError(400, "Format JSON tidak valid.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      statusCode = 400;
      return jsonError(400, "Body request harus berupa object JSON.");
    }

    const payload = body as Record<string, unknown>;
    const requestedInstanceId = payload.instanceId;
    const to = payload.to;
    const message = payload.message;
    const imageUrl = payload.imageUrl;
    if (imageUrl !== undefined) {
      try {
        if (typeof imageUrl !== "string" || imageUrl.length > 8192) throw new Error();
        const url = new URL(imageUrl);
        if (url.protocol !== "https:" || url.username || url.password || url.hash || (url.port && url.port !== "443")) throw new Error();
      } catch {
        statusCode = 400;
        return jsonError(400, "imageUrl harus berupa URL HTTPS publik tanpa kredensial.");
      }
    }

    if (
      typeof requestedInstanceId !== "string" ||
      requestedInstanceId.trim().length === 0 ||
      requestedInstanceId.length > 30
    ) {
      statusCode = 400;
      return jsonError(400, "instanceId wajib diisi.");
    }

    if (typeof to !== "string" || !/^\d{8,15}$/.test(to)) {
      statusCode = 400;
      return jsonError(
        400,
        "Nomor tujuan harus berupa angka 8–15 digit dengan kode negara.",
      );
    }

    if (
      typeof message !== "string" ||
      message.trim().length === 0 ||
      message.length > (imageUrl ? 1024 : 4000)
    ) {
      statusCode = 400;
      return jsonError(400, imageUrl ? "Caption wajib diisi dengan maksimal 1024 karakter." : "Pesan wajib diisi dengan maksimal 4000 karakter.");
    }

    // 5. Pastikan instance milik Account pemilik API Key.
    const instance = await prisma.gatewayInstance.findFirst({
      where: {
        id: requestedInstanceId,
        accountId,
        isActive: true,
        ...(apiKey.instanceId ? { id: apiKey.instanceId } : {}),
      },
      select: {
        id: true,
        gatewayId: true,
        status: true,
      },
    });

    if (!instance) {
      statusCode = 404;
      return jsonError(404, "Instance tidak ditemukan.");
    }

    instanceId = instance.id;

    if (instance.status !== "CONNECTED") {
      statusCode = 409;
      return jsonError(409, "Instance WhatsApp belum terhubung.");
    }

    const instanceRate = await consumeRateLimit(hashRateLimitKey("api-instance", instance.id), Number(process.env.INSTANCE_RATE_LIMIT ?? 20), 60);
    rateHeaders = { ...rateHeaders, "X-RateLimit-Limit": String(Number(process.env.INSTANCE_RATE_LIMIT ?? 20)), "X-RateLimit-Remaining": String(instanceRate.remaining), "X-RateLimit-Reset": String(Math.ceil(Date.now() / 1000) + instanceRate.retryAfterSeconds) };
    if (!instanceRate.allowed) {
      statusCode = 429;
      return NextResponse.json({ success: false, error: "Terlalu banyak permintaan." }, { status: 429, headers: { ...rateHeaders, "Retry-After": String(instanceRate.retryAfterSeconds) } });
    }

    const headerIdempotencyKey = request.headers.get("Idempotency-Key");
    const bodyClientMessageId = payload.clientMessageId;
    if (
      (headerIdempotencyKey !== null && (headerIdempotencyKey.length < 1 || headerIdempotencyKey.length > 64)) ||
      (bodyClientMessageId !== undefined && (typeof bodyClientMessageId !== "string" || bodyClientMessageId.length < 1 || bodyClientMessageId.length > 64)) ||
      (headerIdempotencyKey !== null && typeof bodyClientMessageId === "string" && headerIdempotencyKey !== bodyClientMessageId)
    ) {
      statusCode = 400;
      return jsonError(400, "Idempotency-Key atau clientMessageId harus berisi 1–64 karakter dan tidak boleh berbeda.");
    }
    const suppliedIdempotencyKey = headerIdempotencyKey ?? (typeof bodyClientMessageId === "string" ? bodyClientMessageId : null);
    let idempotencyId: string | null = null;
    if (suppliedIdempotencyKey) {
      const keyHash = createHash("sha256").update(suppliedIdempotencyKey).digest("hex");
      const requestHash = createHash("sha256").update(JSON.stringify({ to, message, ...(imageUrl ? { imageUrl } : {}) })).digest("hex");
      await prisma.messageIdempotency.deleteMany({ where: { apiKeyId: apiKey.id, instanceId: instance.id, keyHash, expiresAt: { lte: new Date() } } });
      try {
        const created = await prisma.messageIdempotency.create({ data: { apiKeyId: apiKey.id, instanceId: instance.id, keyHash, requestHash, status: "IN_PROGRESS", expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
        idempotencyId = created.id;
      } catch {
        const prior = await prisma.messageIdempotency.findUnique({ where: { apiKeyId_instanceId_keyHash: { apiKeyId: apiKey.id, instanceId: instance.id, keyHash } } });
        if (!prior) {
          statusCode = 409;
          return NextResponse.json({ success: false, error: "Idempotency key already used for a different request.", code: "idempotency_key_reused" }, { status: 409 });
        }
        const disposition = classifyIdempotencyRecord(prior, requestHash);
        if (disposition === "expired") {
          await prisma.messageIdempotency.deleteMany({ where: { id: prior.id, expiresAt: { lte: new Date() } } });
          try {
            const created = await prisma.messageIdempotency.create({ data: { apiKeyId: apiKey.id, instanceId: instance.id, keyHash, requestHash, status: "IN_PROGRESS", expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
            idempotencyId = created.id;
          } catch {
            statusCode = 409;
            return NextResponse.json({ success: false, error: "Request with this idempotency key is still in progress.", code: "request_in_progress" }, { status: 409 });
          }
        } else if (disposition === "conflict") {
          statusCode = 409;
          return NextResponse.json({ success: false, error: "Idempotency key already used for a different request.", code: "idempotency_key_reused" }, { status: 409 });
        } else if (disposition === "in_progress") {
          statusCode = 409;
          return NextResponse.json({ success: false, error: "Request with this idempotency key is still in progress.", code: "request_in_progress" }, { status: 409 });
        } else {
          statusCode = 200;
          return NextResponse.json(prior.response, { headers: { ...rateHeaders, "Idempotent-Replay": "true" } });
        }
      }
    }

    // 6. Kirim melalui koneksi internal ke Gateway Engine.
    const result = await sendGatewayMessage(
      instance.gatewayId,
      to,
      message,
      imageUrl as string | undefined,
    );

    after(() => emitInstanceWebhook(instance.id, "message.status", {
      messageId: result.messageId,
      ...(typeof payload.clientMessageId === "string" ? { clientMessageId: payload.clientMessageId } : {}),
      to,
      status: "sent",
      timestamp: new Date().toISOString(),
    }));

    statusCode = 200;

    const responseBody = {
      success: true,
      message: "Message sent successfully",
      data: {
        instanceId: instance.id,
        to,
        messageId: result.messageId,
      },
    };
    if (idempotencyId) await prisma.messageIdempotency.update({ where: { id: idempotencyId }, data: { status: "COMPLETE", response: responseBody } });
    return NextResponse.json(responseBody, { headers: rateHeaders });
  } catch (error) {
    if (error instanceof GatewayApiError) {
      statusCode = error.status === 503 ? 503 : 502;

      return jsonError(
        statusCode,
        statusCode === 503
          ? "Gateway WhatsApp sedang tidak tersedia."
          : "Gateway gagal memproses pengiriman pesan.",
      );
    }

    console.error("Public API send message error:", error);
    statusCode = 500;
    return jsonError(500, "Terjadi kesalahan internal server.");
  } finally {
    if (accountId && apiKeyId) {
      await writeRequestLog({
        accountId,
        apiKeyId,
        instanceId,
        statusCode,
        durationMs: Date.now() - startedAt,
        request,
      });
    }
  }
}

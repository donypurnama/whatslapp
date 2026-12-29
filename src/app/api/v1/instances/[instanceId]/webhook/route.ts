import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicApi, isSafeWebhookUrl } from "@/lib/public-api-auth";
import { encryptWebhookSecret } from "@/lib/webhook-crypto";
import { updateGatewayWebhookConfig, disableGatewayWebhook } from "@/lib/gateway-client";

const EVENTS = ["message.received", "connection.update", "message.status", "webhook.test"];

async function loadConfig(instanceId: string, accountId: string) {
  return prisma.gatewayInstance.findFirst({ where: { id: instanceId, accountId, isActive: true }, include: { webhookConfig: true } });
}

export async function GET(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "webhooks:manage", instanceId);
  if (auth.error) return auth.error;
  const instance = await loadConfig(instanceId, auth.key.accountId);
  if (!instance) return NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404, headers: auth.key.rateHeaders });
  const config = instance.webhookConfig;
  return NextResponse.json({ enabled: config?.isEnabled ?? false, url: config?.url ?? null, events: config?.events ?? EVENTS, secretConfigured: Boolean(config) }, { headers: auth.key.rateHeaders });
}

export async function PUT(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "webhooks:manage", instanceId);
  if (auth.error) return auth.error;
  const instance = await loadConfig(instanceId, auth.key.accountId);
  if (!instance) return NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404, headers: auth.key.rateHeaders });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ success: false, error: "Format JSON tidak valid." }, { status: 400 }); }
  const input = body as { url?: unknown; secret?: unknown; events?: unknown };
  if (typeof input?.url !== "string" || input.url.length > 1000 || !isSafeWebhookUrl(input.url)) return NextResponse.json({ success: false, error: "URL webhook harus HTTPS (HTTP localhost hanya di non-production)." }, { status: 400 });
  if (typeof input.secret !== "string" || input.secret.length < 16 || input.secret.length > 128) return NextResponse.json({ success: false, error: "Secret webhook harus 16–128 karakter." }, { status: 400 });
  const events = input.events === undefined ? EVENTS : input.events;
  if (!Array.isArray(events) || events.some((event) => typeof event !== "string" || !EVENTS.includes(event))) return NextResponse.json({ success: false, error: "Daftar event tidak valid." }, { status: 400 });
  try {
    const encrypted = encryptWebhookSecret(input.secret);
    await updateGatewayWebhookConfig(instance.gatewayId, input.url, input.secret);
    await prisma.webhookConfig.upsert({ where: { instanceId }, create: { instanceId, url: input.url, secretEncrypted: encrypted, events, isEnabled: true }, update: { url: input.url, secretEncrypted: encrypted, events, isEnabled: true } });
    return NextResponse.json({ enabled: true, url: input.url, events, secretConfigured: true }, { headers: auth.key.rateHeaders });
  } catch {
    return NextResponse.json({ success: false, error: "Gateway webhook tidak dapat diperbarui." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "webhooks:manage", instanceId);
  if (auth.error) return auth.error;
  const instance = await loadConfig(instanceId, auth.key.accountId);
  if (!instance) return NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404, headers: auth.key.rateHeaders });
  try {
    await disableGatewayWebhook(instance.gatewayId);
    await prisma.webhookConfig.deleteMany({ where: { instanceId } });
    return NextResponse.json({ enabled: false }, { headers: auth.key.rateHeaders });
  } catch {
    return NextResponse.json({ success: false, error: "Gateway webhook tidak dapat dihapus." }, { status: 503 });
  }
}

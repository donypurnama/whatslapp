import { prisma } from "@/lib/prisma";
import { decryptWebhookSecret } from "@/lib/webhook-crypto";
import { buildWebhookEnvelope, deliverWebhook } from "@/lib/webhook-signing";

export async function sendConfiguredWebhookTest(instanceId: string, accountId: string): Promise<number | null> {
  const config = await prisma.webhookConfig.findFirst({
      where: { instanceId, isEnabled: true, instance: { accountId, isActive: true } },
      select: { url: true, secretEncrypted: true, events: true },
    });
  if (!config) return null;
  if (!Array.isArray(config.events) || !config.events.includes("webhook.test")) return null;
  const body = JSON.stringify(buildWebhookEnvelope("webhook.test", instanceId, { timestamp: new Date().toISOString() }));
  return deliverWebhook(config.url, decryptWebhookSecret(config.secretEncrypted), body, "webhook.test");
}

export async function emitInstanceWebhook(
  instanceId: string,
  event: "connection.update" | "message.status",
  data: Record<string, unknown>,
) {
  try {
    const config = await prisma.webhookConfig.findFirst({
      where: { instanceId, isEnabled: true, instance: { isActive: true } },
      select: { url: true, secretEncrypted: true, events: true },
    });
    if (!config || !Array.isArray(config.events) || !config.events.includes(event)) return;
    const body = JSON.stringify(buildWebhookEnvelope(event, instanceId, data));
    await deliverWebhook(config.url, decryptWebhookSecret(config.secretEncrypted), body, event);
  } catch {
    // Delivery failures must not change the result of the originating API request.
  }
}

import { createHmac, randomUUID } from "node:crypto";
import { deliverSecureWebhook } from "./secure-webhook-transport.ts";

export function buildWebhookEnvelope(event: string, instanceId: string, data: Record<string, unknown>) {
  return { id: randomUUID(), event, instanceId, data };
}

export function signedWebhookHeaders(secret: string, body: string, event = "webhook.test") {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return {
    "Content-Type": "application/json",
    "X-Gateway-Event": event,
    "X-Gateway-Timestamp": timestamp,
    "X-Gateway-Signature": `sha256=${signature}`,
  };
}

export async function deliverWebhook(url: string, secret: string, body: string, event = "webhook.test") {
  return deliverSecureWebhook(url, body, signedWebhookHeaders(secret, body, event));
}

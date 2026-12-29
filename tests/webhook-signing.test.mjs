import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { buildWebhookEnvelope, signedWebhookHeaders } from "../src/lib/webhook-signing.ts";
import { deliverSecureWebhook } from "../src/lib/secure-webhook-transport.ts";
import { decryptWebhookSecret, encryptWebhookSecret } from "../src/lib/webhook-crypto.ts";

test("webhook signature uses timestamp + dot + raw request body", () => {
  const body = '{"event":"webhook.test"}';
  const secret = "a".repeat(32);
  const headers = signedWebhookHeaders(secret, body);
  const expected = createHmac("sha256", secret)
    .update(`${headers["X-Gateway-Timestamp"]}.${body}`)
    .digest("hex");
  assert.equal(headers["X-Gateway-Signature"], `sha256=${expected}`);
  assert.equal(headers["X-Gateway-Event"], "webhook.test");
});

test("new webhook envelope retains instanceId and has a unique event id", () => {
  const event = buildWebhookEnvelope("connection.update", "cmw-instance", { status: "connected" });
  const secondEvent = buildWebhookEnvelope("connection.update", "cmw-instance", { status: "connected" });
  assert.equal(event.event, "connection.update");
  assert.equal(event.instanceId, "cmw-instance");
  assert.equal(event.data.status, "connected");
  assert.notEqual(event.id, secondEvent.id);
});

test("webhook delivery retries 5xx and returns the successful response", async () => {
  let calls = 0;
  const sendOne = async () => {
    calls += 1;
    return calls < 2 ? 503 : 200;
  };
  const headers = signedWebhookHeaders("s".repeat(32), "{}");
  const result = await deliverSecureWebhook("https://receiver.example/hook", "{}", headers, sendOne);
  assert.equal(result, 200);
  assert.equal(calls, 2);
});

test("webhook delivery retries network errors up to three attempts", async () => {
  let calls = 0;
  const sendOne = async () => {
    calls += 1;
    throw new TypeError("network error");
  };
  await assert.rejects(deliverSecureWebhook("https://receiver.example/hook", "{}", signedWebhookHeaders("s".repeat(32), "{}"), sendOne), /unavailable/);
  assert.equal(calls, 3);
});

test("test webhook endpoint uses the same signed, retrying delivery helper", async () => {
  let receivedHeaders;
  const status = await deliverSecureWebhook("https://receiver.example/hook", "{}", signedWebhookHeaders("s".repeat(32), "{}"), async (_url, _body, headers) => {
    receivedHeaders = headers;
    return 202;
  });
  assert.equal(status, 202);
  assert.match(receivedHeaders["X-Gateway-Signature"], /^sha256=[a-f0-9]{64}$/);
});

test("webhook sender rejects private IP destinations before connecting", async () => {
  const { sendSecureWebhook } = await import("../src/lib/secure-webhook-transport.ts");
  await assert.rejects(sendSecureWebhook("https://127.0.0.1/hook", "{}", {}), /not public/);
  await assert.rejects(sendSecureWebhook("https://[::1]/hook", "{}", {}), /not public/);
});

test("webhook secrets accept 16 to 128 characters and reject values outside the range", () => {
  const previous = process.env.WEBHOOK_ENCRYPTION_KEY;
  process.env.WEBHOOK_ENCRYPTION_KEY = "a".repeat(64);
  try {
    for (const secret of ["s".repeat(16), "s".repeat(128)]) {
      assert.equal(decryptWebhookSecret(encryptWebhookSecret(secret)), secret);
    }
    assert.throws(() => encryptWebhookSecret("s".repeat(15)), /16–128/);
    assert.throws(() => encryptWebhookSecret("s".repeat(129)), /16–128/);
  } finally {
    if (previous === undefined) delete process.env.WEBHOOK_ENCRYPTION_KEY;
    else process.env.WEBHOOK_ENCRYPTION_KEY = previous;
  }
});

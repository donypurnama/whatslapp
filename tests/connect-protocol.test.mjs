import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  buildRedirectUri,
  classifyIdempotencyRecord,
  getAuthorizationCodeState,
  isInstanceAllowedByApiKey,
  isRegisteredRedirectUri,
  isValidConnectRequest,
  parseRedirectUriList,
  verifyPkceVerifier,
} from "../src/lib/connect-protocol.ts";

const verifier = "v".repeat(64);
const challenge = createHash("sha256").update(verifier).digest("base64url");
const connectParams = {
  clientId: "whl_app_test",
  redirectUri: "https://client.example/callback",
  state: "random-state",
  challenge,
  method: "S256",
};

test("Connect requires state and an S256 PKCE challenge", () => {
  assert.equal(isValidConnectRequest(connectParams), true);
  assert.equal(isValidConnectRequest({ ...connectParams, state: "" }), false);
  assert.equal(isValidConnectRequest({ ...connectParams, state: undefined }), false);
  assert.equal(isValidConnectRequest({ ...connectParams, method: "plain" }), false);
});

test("redirect registration enforces exact match and localhost-only HTTP", () => {
  const registered = parseRedirectUriList("https://client.example/callback\nhttp://dev.localhost/callback");
  assert.equal(isRegisteredRedirectUri("https://client.example/callback", registered), true);
  assert.equal(isRegisteredRedirectUri("https://client.example/other", registered), false);
  assert.equal(isRegisteredRedirectUri("http://evil.example/callback", registered), false);
  assert.throws(() => parseRedirectUriList("http://evil.example/callback"));
});

test("PKCE verifier must match the S256 challenge", () => {
  assert.equal(verifyPkceVerifier(verifier, challenge), true);
  assert.equal(verifyPkceVerifier(`${verifier}wrong`, challenge), false);
  assert.equal(verifyPkceVerifier("too-short", challenge), false);
});

test("authorization codes reject reuse, invalidation, and expiry", () => {
  const now = new Date("2026-11-21T00:00:00Z");
  assert.equal(getAuthorizationCodeState({ expiresAt: new Date("2026-11-21T00:05:00Z"), usedAt: null, invalidatedAt: null }, now), "usable");
  assert.equal(getAuthorizationCodeState({ expiresAt: new Date("2026-11-21T00:05:00Z"), usedAt: now, invalidatedAt: null }, now), "used");
  assert.equal(getAuthorizationCodeState({ expiresAt: now, usedAt: null, invalidatedAt: null }, now), "expired");
  assert.equal(getAuthorizationCodeState({ expiresAt: new Date("2026-11-21T00:05:00Z"), usedAt: null, invalidatedAt: now }, now), "invalidated");
});

test("cancelled consent returns access_denied with the original state", () => {
  const callback = new URL(buildRedirectUri("https://client.example/callback?keep=1", { error: "access_denied", state: "state-1" }));
  assert.equal(callback.searchParams.get("keep"), "1");
  assert.equal(callback.searchParams.get("error"), "access_denied");
  assert.equal(callback.searchParams.get("state"), "state-1");
});

test("instance-bound keys cannot cross instances", () => {
  assert.equal(isInstanceAllowedByApiKey("instance-a", "instance-a"), true);
  assert.equal(isInstanceAllowedByApiKey("instance-a", "instance-b"), false);
  assert.equal(isInstanceAllowedByApiKey(null, "instance-b"), true);
});

test("idempotency distinguishes replay, conflict, in-flight, and expiration", () => {
  const now = new Date("2026-11-21T00:00:00Z");
  const base = { requestHash: "hash", status: "COMPLETE", response: { messageId: "m1" }, expiresAt: new Date("2026-11-22T00:00:00Z") };
  assert.equal(classifyIdempotencyRecord(base, "hash", now), "replay");
  assert.equal(classifyIdempotencyRecord(base, "other", now), "conflict");
  assert.equal(classifyIdempotencyRecord({ ...base, status: "IN_PROGRESS", response: null }, "hash", now), "in_progress");
  assert.equal(classifyIdempotencyRecord({ ...base, expiresAt: now }, "hash", now), "expired");
});

import { createHash } from "node:crypto";

export function isAllowedRedirectUri(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 1000) return false;
  try {
    const url = new URL(value);
    const localhost = url.hostname === "localhost" || url.hostname.endsWith(".localhost");
    if (url.protocol !== "https:" && !(url.protocol === "http:" && localhost)) return false;
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isRegisteredRedirectUri(candidate: unknown, registered: unknown): candidate is string {
  return isAllowedRedirectUri(candidate) && Array.isArray(registered) && registered.includes(candidate);
}

export function parseRedirectUriList(value: string): string[] {
  const uris = value.split(/\r?\n/).map((uri) => uri.trim()).filter(Boolean);
  if (!uris.length) throw new Error("Tambahkan minimal satu redirect URI.");
  if (uris.some((uri) => !isAllowedRedirectUri(uri))) throw new Error("Redirect harus HTTPS; HTTP hanya untuk localhost.");
  return [...new Set(uris)];
}

export function isValidPkceChallenge(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function isValidConnectRequest(input: {
  clientId: unknown;
  redirectUri: unknown;
  state: unknown;
  challenge: unknown;
  method: unknown;
}): boolean {
  return typeof input.clientId === "string" && input.clientId.length > 0 && input.clientId.length <= 80 &&
    isAllowedRedirectUri(input.redirectUri) && typeof input.state === "string" && input.state.length > 0 && input.state.length <= 512 &&
    input.method === "S256" && isValidPkceChallenge(input.challenge);
}

export function verifyPkceVerifier(verifier: unknown, expectedChallenge: string): boolean {
  if (typeof verifier !== "string" || verifier.length < 43 || verifier.length > 128 || !/^[A-Za-z0-9._~-]+$/.test(verifier)) return false;
  return createHash("sha256").update(verifier).digest("base64url") === expectedChallenge;
}

export function buildRedirectUri(uri: string, values: Record<string, string>) {
  const callback = new URL(uri);
  for (const [key, value] of Object.entries(values)) callback.searchParams.set(key, value);
  return callback.toString();
}

export function getAuthorizationCodeState(input: {
  expiresAt: Date;
  usedAt: Date | null;
  invalidatedAt: Date | null;
}, now = new Date()): "usable" | "expired" | "used" | "invalidated" {
  if (input.invalidatedAt) return "invalidated";
  if (input.usedAt) return "used";
  if (input.expiresAt <= now) return "expired";
  return "usable";
}

export function isInstanceAllowedByApiKey(restrictedInstanceId: string | null, requestedInstanceId: string) {
  return restrictedInstanceId === null || restrictedInstanceId === requestedInstanceId;
}

export function classifyIdempotencyRecord(input: {
  requestHash: string;
  status: string;
  response: unknown;
  expiresAt: Date;
}, requestHash: string, now = new Date()): "expired" | "conflict" | "in_progress" | "replay" {
  if (input.expiresAt <= now) return "expired";
  if (input.requestHash !== requestHash) return "conflict";
  if (input.status !== "COMPLETE" || !input.response) return "in_progress";
  return "replay";
}

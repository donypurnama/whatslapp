import { Resolver } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";

type ResolvedAddress = { address: string; family: 4 | 6 };
const MAX_BODY_BYTES = 1024 * 1024;

function ipv6Groups(address: string): number[] | null {
  let value = address.toLowerCase().split("%")[0];
  if (value.includes(".")) {
    const colon = value.lastIndexOf(":");
    const octets = value.slice(colon + 1).split(".").map(Number);
    if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
    value = `${value.slice(0, colon)}:${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const groups = halves.length === 1 ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  if (groups.length !== 8 || groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  return groups.map((group) => Number.parseInt(group, 16));
}

function isPublicIp(address: string, family: number) {
  if (family === 4) {
    const octets = address.split(".").map(Number);
    if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
    const [a, b, c] = octets;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 0 || b === 168)) return false;
    if (a === 192 && b === 0 && c === 2) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (family !== 6) return false;
  const groups = ipv6Groups(address);
  if (!groups || groups[0] < 0x2000 || groups[0] > 0x3fff) return false; // Global unicast 2000::/3 only.
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return false; // Documentation prefix.
  if (groups[0] === 0x2001 && [0x0000, 0x0010, 0x0020].includes(groups[1])) return false;
  return true;
}

function localHttpHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  return host === "localhost" || host.endsWith(".localhost");
}

async function resolveTarget(hostname: string): Promise<ResolvedAddress> {
  const host = hostname.replace(/^\[|\]$/g, "");
  const literalFamily = net.isIP(host);
  if (literalFamily) {
    if (!isPublicIp(host, literalFamily)) throw new Error("Webhook target is not public.");
    return { address: host, family: literalFamily as 4 | 6 };
  }

  const resolver = new Resolver();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const settled = await Promise.race([
      Promise.allSettled([resolver.resolve4(host), resolver.resolve6(host)]),
      new Promise<never>((_, reject) => { timeout = setTimeout(() => { resolver.cancel(); reject(new Error("Webhook DNS timeout.")); }, 5000); }),
    ]);
    const addresses: ResolvedAddress[] = [];
    settled.forEach((result, index) => {
      if (result.status === "fulfilled") addresses.push(...result.value.map((address) => ({ address, family: (index === 0 ? 4 : 6) as 4 | 6 })));
      else if (!(["ENODATA", "ENOTFOUND"].includes((result.reason as NodeJS.ErrnoException)?.code ?? ""))) throw new Error("Webhook DNS resolution failed.");
    });
    if (!addresses.length || addresses.some((item) => !isPublicIp(item.address, item.family))) throw new Error("Webhook target is not public.");
    return addresses[0];
  } finally {
    if (timeout) clearTimeout(timeout);
    resolver.cancel();
  }
}

export async function sendSecureWebhook(urlValue: string, body: string, headers: Record<string, string>) {
  if (typeof body !== "string" || Buffer.byteLength(body) > MAX_BODY_BYTES) throw new Error("Webhook payload is too large.");
  const url = new URL(urlValue);
  const localhost = localHttpHost(url.hostname);
  if (url.username || url.password || url.hash || (url.protocol !== "https:" && !(url.protocol === "http:" && process.env.NODE_ENV !== "production" && localhost))) throw new Error("Webhook target is not allowed.");
  if (url.protocol === "https:" && url.port && url.port !== "443") throw new Error("Webhook port is not allowed.");

  const target = localhost && url.protocol === "http:" ? { address: "127.0.0.1", family: 4 as const } : await resolveTarget(url.hostname);
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const transport = url.protocol === "https:" ? https : http;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await new Promise<number>((resolve, reject) => {
      const req = transport.request(url, {
        method: "POST",
        headers: { ...headers, "Content-Length": Buffer.byteLength(body) },
        agent: false,
        signal: controller.signal,
        lookup: (_host, options, callback) => {
          const pinned = [{ address: target.address, family: target.family }];
          if (options?.all) callback(null, pinned);
          else callback(null, target.address, target.family);
        },
        servername: url.protocol === "https:" && !net.isIP(hostname) ? hostname : undefined,
        rejectUnauthorized: true,
      }, (response) => {
        const status = response.statusCode ?? 0;
        response.on("error", () => {});
        response.destroy();
        resolve(status);
      });
      req.on("error", () => reject(controller.signal.aborted ? new Error("Webhook request timed out.") : new Error("Webhook delivery failed.")));
      req.end(body);
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function deliverSecureWebhook(
  url: string,
  body: string,
  headers: Record<string, string>,
  sendOne: typeof sendSecureWebhook = sendSecureWebhook,
) {
  let status: number | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      status = await sendOne(url, body, headers);
      if (status < 500 || attempt === 2) return status;
    } catch {
      if (attempt === 2) throw new Error("Webhook receiver unavailable.");
    }
    await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
  }
  return status ?? 0;
}

"use server";

import { randomBytes } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createGatewayInstance } from "@/lib/gateway-client";
import { sha256 } from "@/lib/public-api-auth";
import { buildRedirectUri, isRegisteredRedirectUri, isValidPkceChallenge } from "@/lib/connect-protocol";
import { redirect } from "next/navigation";

function callbackUrl(values: Record<string, string>) {
  return `/connect?${new URLSearchParams(values).toString()}`;
}

export async function createConnectInstance(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Silakan login kembali.");
  const appId = String(formData.get("appId") ?? "");
  const accountId = String(formData.get("accountId") ?? "");
  const name = String(formData.get("name") ?? "WhatsApp").trim().slice(0, 100);
  const params = JSON.parse(String(formData.get("params") ?? "{}")) as Record<string, string>;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, isActive: true } });
  const account = await prisma.account.findFirst({ where: { id: accountId, status: "ACTIVE", ...(user?.role === "SUPER_ADMIN" ? {} : { members: { some: { userId: session.user.id, role: { in: ["OWNER", "ADMIN", "DEVELOPER"] } } } }) } });
  if (!user?.isActive || !account || !appId || !name) throw new Error("Account tidak tersedia untuk membuat instance.");
  const app = await prisma.clientApp.findUnique({ where: { id: appId }, select: { clientId: true, redirectUris: true } });
  if (!app || !isRegisteredRedirectUri(params.redirect_uri, app.redirectUris) || !params.state || params.state.length > 512 || !isValidPkceChallenge(params.code_challenge)) throw new Error("Permintaan Connect tidak valid.");
  const gateway = await createGatewayInstance();
  const instance = await prisma.gatewayInstance.create({ data: { accountId, gatewayId: gateway.id, name, phoneNumber: gateway.phoneNumber, status: gateway.connected ? "CONNECTED" : gateway.qrAvailable ? "QR_PENDING" : gateway.connecting ? "CONNECTING" : "DISCONNECTED", connectedAt: gateway.connected ? new Date() : null } });
  redirect(callbackUrl({ client_id: app.clientId, redirect_uri: params.redirect_uri, state: params.state, code_challenge: params.code_challenge, code_challenge_method: "S256", instance_id: instance.id }));
}

export async function authorizeConnect(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Silakan login kembali.");
  const activeUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true } });
  const clientId = String(formData.get("clientId") ?? "");
  const redirectUri = String(formData.get("redirectUri") ?? "");
  const state = String(formData.get("state") ?? "");
  const challenge = String(formData.get("challenge") ?? "");
  const instanceId = String(formData.get("instanceId") ?? "");
  const app = await prisma.clientApp.findUnique({ where: { clientId }, select: { id: true, redirectUris: true } });
  const instance = await prisma.gatewayInstance.findFirst({ where: { id: instanceId, isActive: true, account: { status: "ACTIVE", ...(session.user.role === "SUPER_ADMIN" ? {} : { members: { some: { userId: session.user.id } } }) } } });
  if (!activeUser?.isActive || !app || !isRegisteredRedirectUri(redirectUri, app.redirectUris) || !instance || !state || state.length > 512 || !isValidPkceChallenge(challenge)) throw new Error("Permintaan Connect tidak valid.");
  if (instance.status !== "CONNECTED") throw new Error("Hubungkan instance sebelum mengizinkan aplikasi.");
  const code = randomBytes(32).toString("base64url");
  await prisma.connectAuthorizationCode.create({ data: { codeHash: sha256(code), clientAppId: app.id, redirectUri, userId: session.user.id, instanceId, codeChallenge: challenge, expiresAt: new Date(Date.now() + 5 * 60 * 1000) } });
  redirect(buildRedirectUri(redirectUri, { code, state }));
}

export async function cancelConnect(formData: FormData) {
  const redirectUri = String(formData.get("redirectUri") ?? "");
  const state = String(formData.get("state") ?? "");
  if (!state || state.length > 512) throw new Error("State tidak valid.");
  const clientId = String(formData.get("clientId") ?? "");
  const app = await prisma.clientApp.findUnique({ where: { clientId }, select: { redirectUris: true } });
  if (!app || !isRegisteredRedirectUri(redirectUri, app.redirectUris)) throw new Error("Redirect URI tidak valid.");
  redirect(buildRedirectUri(redirectUri, { error: "access_denied", state }));
}

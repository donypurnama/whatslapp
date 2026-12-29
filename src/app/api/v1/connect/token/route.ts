import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sha256 } from "@/lib/public-api-auth";
import { getAuthorizationCodeState, isRegisteredRedirectUri, verifyPkceVerifier } from "@/lib/connect-protocol";

export async function POST(request: NextRequest) {
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return NextResponse.json({ success: false, error: "Invalid JSON." }, { status: 400 }); }
  const { client_id, client_secret, code, redirect_uri, code_verifier } = input;
  if ([client_id, client_secret, code, redirect_uri, code_verifier].some((value) => typeof value !== "string")) return NextResponse.json({ success: false, error: "Missing token request parameter." }, { status: 400 });
  const app = await prisma.clientApp.findUnique({ where: { clientId: client_id as string } });
  if (!app || sha256(client_secret as string) !== app.clientSecretHash) return NextResponse.json({ success: false, error: "Invalid client credentials." }, { status: 401 });
  const codeHash = sha256(code as string);
  const authorization = await prisma.connectAuthorizationCode.findUnique({ where: { codeHash } });
  if (!authorization) return NextResponse.json({ success: false, error: "Invalid authorization code." }, { status: 400 });
  if (getAuthorizationCodeState(authorization) !== "usable") {
    await prisma.connectAuthorizationCode.updateMany({ where: { id: authorization.id, usedAt: null }, data: { invalidatedAt: new Date() } });
    return NextResponse.json({ success: false, error: "Authorization code is expired or already used." }, { status: 400 });
  }
  if (authorization.clientAppId !== app.id || authorization.redirectUri !== redirect_uri || !isRegisteredRedirectUri(redirect_uri, app.redirectUris)) {
    await prisma.connectAuthorizationCode.update({ where: { id: authorization.id }, data: { invalidatedAt: new Date() } });
    return NextResponse.json({ success: false, error: "redirect_uri mismatch." }, { status: 400 });
  }
  if (!verifyPkceVerifier(code_verifier, authorization.codeChallenge)) {
    await prisma.connectAuthorizationCode.update({ where: { id: authorization.id }, data: { invalidatedAt: new Date() } });
    return NextResponse.json({ success: false, error: "Invalid PKCE verifier." }, { status: 400 });
  }
  const claimed = await prisma.connectAuthorizationCode.updateMany({ where: { id: authorization.id, usedAt: null, invalidatedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
  if (!claimed.count) return NextResponse.json({ success: false, error: "Authorization code already used." }, { status: 400 });

  const instance = await prisma.gatewayInstance.findFirst({ where: { id: authorization.instanceId, isActive: true, account: { status: "ACTIVE" } } });
  if (!instance) return NextResponse.json({ success: false, error: "Instance not found." }, { status: 404 });
  const user = await prisma.user.findUnique({ where: { id: authorization.userId }, select: { role: true, isActive: true } });
  if (!user?.isActive || (user.role !== "SUPER_ADMIN" && !(await prisma.accountMember.findUnique({ where: { accountId_userId: { accountId: instance.accountId, userId: authorization.userId } }, select: { id: true } })))) return NextResponse.json({ success: false, error: "Instance not found." }, { status: 404 });
  const apiKey = `whl_live_${randomBytes(32).toString("hex")}`;
  const keyHash = sha256(apiKey);
  const previous = await prisma.clientAppGrant.findUnique({ where: { clientAppId_instanceId: { clientAppId: app.id, instanceId: instance.id } } });
  if (previous) await prisma.apiKey.updateMany({ where: { id: previous.apiKeyId, revokedAt: null }, data: { revokedAt: new Date() } });
  const key = await prisma.apiKey.create({ data: { accountId: instance.accountId, instanceId: instance.id, name: `${app.name} connection`, prefix: apiKey.slice(0, 17), keyHash, scopes: ["messages:send", "instances:read", "webhooks:manage"] } });
  await prisma.clientAppGrant.upsert({ where: { clientAppId_instanceId: { clientAppId: app.id, instanceId: instance.id } }, create: { clientAppId: app.id, instanceId: instance.id, userId: authorization.userId, apiKeyId: key.id }, update: { userId: authorization.userId, apiKeyId: key.id, revokedAt: null } });
  return NextResponse.json({ instanceId: instance.id, gatewayId: instance.gatewayId, phone: instance.phoneNumber, apiKey });
}

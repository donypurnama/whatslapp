"use server";

import { randomBytes } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sha256 } from "@/lib/public-api-auth";
import { parseRedirectUriList } from "@/lib/connect-protocol";
import { revalidatePath } from "next/cache";

async function getAccounts() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Silakan login kembali.");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, isActive: true, role: true } });
  if (!user?.isActive) throw new Error("Akun tidak aktif.");
  const accounts = user.role === "SUPER_ADMIN"
    ? await prisma.account.findMany({ where: { status: "ACTIVE" }, select: { id: true } })
    : (await prisma.accountMember.findMany({ where: { userId: user.id, role: { in: ["OWNER", "ADMIN", "DEVELOPER"] }, account: { status: "ACTIVE" } }, select: { account: { select: { id: true } } } })).map((item) => item.account);
  return { user, accountIds: accounts.map((account) => account.id) };
}

export async function createClientApp(_previous: { message?: string; secret?: string }, formData: FormData) {
  try {
    const { user, accountIds } = await getAccounts();
    const accountId = String(formData.get("accountId") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const redirects = parseRedirectUriList(String(formData.get("redirectUris") ?? ""));
    if (!accountIds.includes(accountId)) throw new Error("Account tidak dapat dikelola.");
    if (!name || name.length > 100) throw new Error("Nama aplikasi wajib diisi (maksimal 100 karakter).");
    const clientId = `whl_app_${randomBytes(18).toString("hex")}`;
    const clientSecret = `whl_secret_${randomBytes(32).toString("hex")}`;
    await prisma.clientApp.create({ data: { ownerAccountId: accountId, ownerUserId: user.id, name, clientId, clientSecretHash: sha256(clientSecret), redirectUris: redirects } });
    revalidatePath("/dashboard/apps");
    return { message: `Aplikasi ${name} dibuat. Simpan client_secret ini sekarang.`, secret: clientSecret };
  } catch (error) { return { message: error instanceof Error ? error.message : "Gagal membuat aplikasi." }; }
}

export async function rotateClientSecret(_previous: { message?: string; secret?: string }, formData: FormData) {
  try {
    const { user, accountIds } = await getAccounts();
    const id = String(formData.get("appId") ?? "");
    const app = await prisma.clientApp.findFirst({ where: { id, ownerAccountId: { in: accountIds }, ownerUserId: user.id } });
    if (!app) throw new Error("Aplikasi tidak ditemukan.");
    const secret = `whl_secret_${randomBytes(32).toString("hex")}`;
    await prisma.clientApp.update({ where: { id }, data: { clientSecretHash: sha256(secret) } });
    revalidatePath("/dashboard/apps");
    return { message: `Secret ${app.name} telah dirotasi. Simpan sekarang.`, secret };
  } catch (error) { return { message: error instanceof Error ? error.message : "Gagal merotasi secret." }; }
}

export async function updateRedirectUris(formData: FormData) {
  const { user, accountIds } = await getAccounts();
  const id = String(formData.get("appId") ?? "");
  const uris = parseRedirectUriList(String(formData.get("redirectUris") ?? ""));
  const app = await prisma.clientApp.findFirst({ where: { id, ownerAccountId: { in: accountIds }, ownerUserId: user.id } });
  if (!app) throw new Error("Aplikasi tidak ditemukan.");
  await prisma.clientApp.update({ where: { id }, data: { redirectUris: uris } });
  revalidatePath("/dashboard/apps");
}

export async function deleteClientApp(formData: FormData) {
  const { user, accountIds } = await getAccounts();
  const id = String(formData.get("appId") ?? "");
  const app = await prisma.clientApp.findFirst({ where: { id, ownerAccountId: { in: accountIds }, ownerUserId: user.id } });
  if (!app) throw new Error("Aplikasi tidak ditemukan.");
  const grants = await prisma.clientAppGrant.findMany({ where: { clientAppId: id }, select: { apiKeyId: true } });
  await prisma.$transaction([
    prisma.apiKey.updateMany({ where: { id: { in: grants.map((grant) => grant.apiKeyId) }, revokedAt: null }, data: { revokedAt: new Date() } }),
    prisma.clientApp.delete({ where: { id } }),
  ]);
  revalidatePath("/dashboard/apps");
}

"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function revokeConnectedApp(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Silakan login kembali.");
  const grantId = String(formData.get("grantId") ?? "");
  const grant = await prisma.clientAppGrant.findFirst({ where: { id: grantId, instance: { account: { status: "ACTIVE", ...(session.user.role === "SUPER_ADMIN" ? {} : { members: { some: { userId: session.user.id } } }) } } } });
  if (!grant) throw new Error("Akses aplikasi tidak ditemukan.");
  await prisma.$transaction([
    prisma.apiKey.updateMany({ where: { id: grant.apiKeyId, revokedAt: null }, data: { revokedAt: new Date() } }),
    prisma.clientAppGrant.update({ where: { id: grantId }, data: { revokedAt: new Date() } }),
  ]);
  revalidatePath("/dashboard/connected-apps");
}

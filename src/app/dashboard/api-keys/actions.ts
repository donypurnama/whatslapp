"use server";

import { randomBytes, createHash } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const MANAGER_ROLES = ["OWNER", "ADMIN", "DEVELOPER"] as const;

async function getAuthorizedAccount(accountId: string, requireManage = true) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("Silakan login kembali.");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new Error("Akun pengguna tidak aktif.");
  }

  const account = await prisma.account.findFirst({
    where: {
      id: accountId,
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
    },
  });

  if (!account) {
    throw new Error("Account tidak ditemukan atau tidak aktif.");
  }

  if (user.role === "SUPER_ADMIN") {
    return account;
  }

  const membership = await prisma.accountMember.findFirst({
    where: {
      accountId,
      userId: user.id,
    },
    select: { role: true },
  });

  if (!membership) {
    throw new Error("Anda tidak memiliki akses ke Account ini.");
  }

  if (
    requireManage &&
    !MANAGER_ROLES.includes(
      membership.role as (typeof MANAGER_ROLES)[number],
    )
  ) {
    throw new Error("Role Anda tidak memiliki izin mengelola API Key.");
  }

  return account;
}

export async function createApiKey(
  _previousState: {
    success: boolean;
    message: string;
    apiKey?: string;
  },
  formData: FormData,
): Promise<{
  success: boolean;
  message: string;
  apiKey?: string;
}> {
  try {
    const accountId = String(formData.get("accountId") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    const expiration = String(formData.get("expiresAt") ?? "").trim();

    if (!accountId) {
      return {
        success: false,
        message: "Account wajib dipilih.",
      };
    }

    if (!name || name.length > 100) {
      return {
        success: false,
        message: "Nama API Key wajib diisi, maksimal 100 karakter.",
      };
    }

    await getAuthorizedAccount(accountId);

    let expiresAt: Date | null = null;

    if (expiration) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expiration)) {
        return {
          success: false,
          message: "Format tanggal kedaluwarsa tidak valid.",
        };
      }

      expiresAt = new Date(`${expiration}T23:59:59.999+07:00`);

      if (
        Number.isNaN(expiresAt.getTime()) ||
        expiresAt.getTime() <= Date.now()
      ) {
        return {
          success: false,
          message: "Tanggal kedaluwarsa harus berada di masa depan.",
        };
      }
    }

    const secret = `whl_live_${randomBytes(32).toString("hex")}`;
    const prefix = secret.slice(0, 17);
    const keyHash = createHash("sha256")
      .update(secret)
      .digest("hex");

    await prisma.apiKey.create({
      data: {
        accountId,
        name,
        prefix,
        keyHash,
        scopes: ["messages:send"],
        expiresAt,
      },
    });

    revalidatePath("/dashboard/api-keys");

    return {
      success: true,
      message: "API Key berhasil dibuat. Salin secret sekarang.",
      apiKey: secret,
    };
  } catch (error) {
    console.error("Create API Key error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal membuat API Key.",
    };
  }
}

export async function revokeApiKey(formData: FormData) {
  try {
    const accountId = String(formData.get("accountId") ?? "").trim();
    const apiKeyId = String(formData.get("apiKeyId") ?? "").trim();

    if (!accountId || !apiKeyId) {
      throw new Error("Data API Key tidak lengkap.");
    }

    await getAuthorizedAccount(accountId);

    const result = await prisma.apiKey.updateMany({
      where: {
        id: apiKeyId,
        accountId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (result.count === 0) {
      throw new Error("API Key tidak ditemukan atau sudah dicabut.");
    }

    revalidatePath("/dashboard/api-keys");
  } catch (error) {
    console.error("Revoke API Key error:", error);
    throw error;
  }
}

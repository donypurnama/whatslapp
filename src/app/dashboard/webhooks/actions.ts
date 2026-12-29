"use server";

import { randomBytes } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  GatewayApiError,
  getGatewayWebhookConfig,
  updateGatewayWebhookConfig,
  disableGatewayWebhook,
} from "@/lib/gateway-client";
import {
  encryptWebhookSecret,
  decryptWebhookSecret,
} from "@/lib/webhook-crypto";
import { revalidatePath } from "next/cache";

const MANAGER_ROLES = ["OWNER", "ADMIN", "DEVELOPER"] as const;

type ActionResult = {
  success: boolean;
  message: string;
  secret?: string;
};

async function getAuthorizedInstance(instanceId: string) {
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

  const instance = await prisma.gatewayInstance.findFirst({
    where: {
      id: instanceId,
      isActive: true,
      account: { status: "ACTIVE" },
    },
    include: {
      webhookConfig: true,
      account: {
        select: { id: true, name: true },
      },
    },
  });

  if (!instance) {
    throw new Error("Instance tidak ditemukan atau tidak aktif.");
  }

  if (user.role === "SUPER_ADMIN") {
    return { instance, canManage: true };
  }

  const membership = await prisma.accountMember.findFirst({
    where: {
      accountId: instance.accountId,
      userId: user.id,
    },
    select: { role: true },
  });

  if (!membership) {
    throw new Error("Anda tidak memiliki akses ke instance ini.");
  }

  return {
    instance,
    canManage: MANAGER_ROLES.includes(
      membership.role as (typeof MANAGER_ROLES)[number],
    ),
  };
}

function validateWebhookUrl(value: string): string {
  let url: URL;

  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Format URL Webhook tidak valid.");
  }

  if (
    url.protocol !== "https:" ||
    (url.port !== "" && url.port !== "443") ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error(
      "Webhook wajib menggunakan HTTPS port 443 tanpa username, password, atau fragment.",
    );
  }

  if (!url.hostname || url.hostname.length > 253) {
    throw new Error("Hostname URL Webhook tidak valid.");
  }

  return url.toString();
}

function createWebhookSecret(): string {
  return `whl_whsec_${randomBytes(32).toString("hex")}`;
}

async function restoreGatewayConfig(
  gatewayId: string,
  previous: {
    url: string;
    secretEncrypted: string;
    isEnabled: boolean;
  } | null,
) {
  try {
    if (previous?.isEnabled) {
      await updateGatewayWebhookConfig(
        gatewayId,
        previous.url,
        decryptWebhookSecret(previous.secretEncrypted),
      );
    } else {
      await disableGatewayWebhook(gatewayId);
    }

    return true;
  } catch {
    console.error(
      "Webhook Gateway compensation failed. Manual reconciliation may be required.",
    );
    return false;
  }
}

export async function saveWebhookConfig(
  _previousState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  let gatewayId = "";
  let previousConfig: {
    url: string;
    secretEncrypted: string;
    isEnabled: boolean;
  } | null = null;
  let gatewayUpdated = false;

  try {
    const instanceId = String(
      formData.get("instanceId") ?? "",
    ).trim();

    const rawUrl = String(
      formData.get("url") ?? "",
    ).trim();

    const rotateSecret =
      formData.get("rotateSecret") === "on";

    if (!instanceId) {
      throw new Error("Instance wajib dipilih.");
    }

    const { instance, canManage } =
      await getAuthorizedInstance(instanceId);

    if (!canManage) {
      throw new Error(
        "Role VIEWER hanya dapat melihat konfigurasi Webhook.",
      );
    }

    const url = validateWebhookUrl(rawUrl);

    previousConfig = instance.webhookConfig
      ? {
          url: instance.webhookConfig.url,
          secretEncrypted:
            instance.webhookConfig.secretEncrypted,
          isEnabled: instance.webhookConfig.isEnabled,
        }
      : null;

    gatewayId = instance.gatewayId;

    if (!previousConfig) {
      const gatewayConfig =
        await getGatewayWebhookConfig(gatewayId);

      if (
        gatewayConfig.enabled ||
        gatewayConfig.secretConfigured
      ) {
        throw new Error(
          "Gateway sudah memiliki konfigurasi Webhook yang belum tercatat di Dashboard. Perlu pemeriksaan administrator sebelum melanjutkan.",
        );
      }
    }

    const secret =
      !previousConfig || rotateSecret
        ? createWebhookSecret()
        : decryptWebhookSecret(
            previousConfig.secretEncrypted,
          );

    const encryptedSecret =
      !previousConfig || rotateSecret
        ? encryptWebhookSecret(secret)
        : previousConfig.secretEncrypted;

    await updateGatewayWebhookConfig(
      gatewayId,
      url,
      secret,
    );

    gatewayUpdated = true;

    try {
      await prisma.webhookConfig.upsert({
        where: { instanceId: instance.id },
        create: {
          instanceId: instance.id,
          url,
          secretEncrypted: encryptedSecret,
          events: ["message.received"],
          isEnabled: true,
        },
        update: {
          url,
          secretEncrypted: encryptedSecret,
          events: ["message.received"],
          isEnabled: true,
        },
      });
    } catch {
      await restoreGatewayConfig(
        gatewayId,
        previousConfig,
      );

      gatewayUpdated = false;

      throw new Error(
        "Gateway berhasil diperbarui, tetapi database gagal menyimpan konfigurasi. Sistem telah mencoba mengembalikan konfigurasi sebelumnya. Periksa kembali sebelum mencoba lagi.",
      );
    }

    revalidatePath("/dashboard/webhooks");
    revalidatePath("/dashboard/instances");

    return {
      success: true,
      message: !previousConfig
        ? "Webhook berhasil dibuat dan diaktifkan. Simpan secret sekarang."
        : rotateSecret
          ? "Konfigurasi berhasil diperbarui dan secret berhasil dirotasi."
          : "Konfigurasi Webhook berhasil diperbarui.",
      ...(!previousConfig || rotateSecret ? { secret } : {}),
    };
  } catch (error) {
    if (gatewayUpdated && gatewayId) {
      await restoreGatewayConfig(
        gatewayId,
        previousConfig,
      );
    }

    if (error instanceof GatewayApiError) {
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyimpan konfigurasi Webhook.",
    };
  }
}

export async function disableWebhookConfig(
  formData: FormData,
): Promise<ActionResult> {
  try {
    const instanceId = String(
      formData.get("instanceId") ?? "",
    ).trim();

    if (!instanceId) {
      throw new Error("Instance wajib dipilih.");
    }

    const { instance, canManage } =
      await getAuthorizedInstance(instanceId);

    if (!canManage) {
      throw new Error(
        "Role Anda tidak memiliki izin menonaktifkan Webhook.",
      );
    }

    const previousConfig = instance.webhookConfig
      ? {
          url: instance.webhookConfig.url,
          secretEncrypted:
            instance.webhookConfig.secretEncrypted,
          isEnabled: instance.webhookConfig.isEnabled,
        }
      : null;

    if (!previousConfig) {
      const gatewayConfig =
        await getGatewayWebhookConfig(instance.gatewayId);

      if (
        gatewayConfig.enabled ||
        gatewayConfig.secretConfigured
      ) {
        throw new Error(
          "Konfigurasi Webhook Gateway belum tercatat di Dashboard. Perlu pemeriksaan administrator.",
        );
      }

      return {
        success: true,
        message: "Belum ada konfigurasi Webhook.",
      };
    }

    await disableGatewayWebhook(instance.gatewayId);

    try {
      await prisma.webhookConfig.update({
        where: { instanceId: instance.id },
        data: { isEnabled: false },
      });
    } catch {
      if (previousConfig.isEnabled) {
        await restoreGatewayConfig(
          instance.gatewayId,
          previousConfig,
        );
      }

      throw new Error(
        "Gateway berhasil menonaktifkan Webhook, tetapi database gagal diperbarui. Sistem telah mencoba memulihkan konfigurasi sebelumnya.",
      );
    }

    revalidatePath("/dashboard/webhooks");
    revalidatePath("/dashboard/instances");

    return {
      success: true,
      message:
        "Webhook berhasil dinonaktifkan. URL dan secret tetap tersimpan di Dashboard.",
    };
  } catch (error) {
    if (error instanceof GatewayApiError) {
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menonaktifkan Webhook.",
    };
  }
}

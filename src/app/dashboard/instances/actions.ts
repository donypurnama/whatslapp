"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  GatewayApiError,
  createGatewayInstance,
  getGatewayInstanceQr,
  getGatewayInstanceStatus,
} from "@/lib/gateway-client";
import { revalidatePath } from "next/cache";

const MANAGER_ROLES = ["OWNER", "ADMIN", "DEVELOPER"] as const;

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
      account: { status: "ACTIVE" },
    },
    include: {
      account: {
        select: { id: true, name: true },
      },
    },
  });

  if (!instance) {
    throw new Error("Instance tidak ditemukan.");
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

function mapGatewayStatus(status: {
  connected: boolean;
  connecting: boolean;
  qrAvailable: boolean;
  lastError: string | null;
}):
  | "CONNECTED"
  | "QR_PENDING"
  | "CONNECTING"
  | "LOGGED_OUT"
  | "ERROR"
  | "DISCONNECTED" {
  if (status.connected) return "CONNECTED";
  if (status.lastError === "logged_out") return "LOGGED_OUT";
  if (status.qrAvailable) return "QR_PENDING";
  if (status.connecting) return "CONNECTING";
  if (status.lastError) return "ERROR";
  return "DISCONNECTED";
}

export async function getInstanceQr(instanceId: string) {
  try {
    const { instance, canManage } =
      await getAuthorizedInstance(instanceId);

    if (!canManage) {
      return {
        success: false,
        message: "Role VIEWER tidak memiliki izin untuk mengambil QR Code.",
      };
    }

    if (!instance.isActive) {
      return {
        success: false,
        message: "Instance sedang dinonaktifkan.",
      };
    }

    const result = await getGatewayInstanceQr(instance.gatewayId);

    if (result.id !== instance.gatewayId || !result.qr) {
      return {
        success: false,
        message: "Respons QR dari Gateway tidak valid.",
      };
    }

    return {
      success: true,
      qr: result.qr,
      expiresInSeconds: result.expiresInSeconds,
    };
  } catch (error) {
    if (error instanceof GatewayApiError) {
      return { success: false, message: error.message };
    }

    console.error("Get instance QR error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal mengambil QR Code.",
    };
  }
}

export async function refreshInstanceStatus(instanceId: string) {
  try {
    const { instance } = await getAuthorizedInstance(instanceId);

    const gatewayStatus = await getGatewayInstanceStatus(
      instance.gatewayId,
    );

    if (gatewayStatus.id !== instance.gatewayId) {
      return {
        success: false,
        message: "Identitas instance Gateway tidak sesuai.",
      };
    }

    const status = mapGatewayStatus(gatewayStatus);

    await prisma.gatewayInstance.update({
      where: { id: instance.id },
      data: {
        status,
        ...(gatewayStatus.phoneNumber
          ? { phoneNumber: gatewayStatus.phoneNumber }
          : {}),
      },
    });

    revalidatePath("/dashboard/instances");
    revalidatePath(`/dashboard/instances/${instance.id}`);

    return {
      success: true,
      status,
      connected: gatewayStatus.connected,
      connecting: gatewayStatus.connecting,
      qrAvailable: gatewayStatus.qrAvailable,
      message: "Status instance berhasil diperbarui.",
    };
  } catch (error) {
    if (error instanceof GatewayApiError) {
      return { success: false, message: error.message };
    }

    console.error("Refresh instance status error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status instance.",
    };
  }
}

export async function createInstance(
  _previousState: { success: boolean; message: string },
  formData: FormData,
): Promise<{ success: boolean; message: string }> {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      success: false,
      message: "Silakan login kembali.",
    };
  }

  const accountId = String(formData.get("accountId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();

  if (!accountId) {
    return {
      success: false,
      message: "Pilih Account terlebih dahulu.",
    };
  }

  if (!name || name.length > 100) {
    return {
      success: false,
      message: "Nama instance wajib diisi, maksimal 100 karakter.",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return {
        success: false,
        message: "Akun pengguna tidak aktif atau tidak ditemukan.",
      };
    }

    const account = await prisma.account.findFirst({
      where: {
        id: accountId,
        status: "ACTIVE",
        ...(user.role === "SUPER_ADMIN"
          ? {}
          : {
              members: {
                some: {
                  userId: user.id,
                  role: {
                    in: ["OWNER", "ADMIN", "DEVELOPER"],
                  },
                },
              },
            }),
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!account) {
      return {
        success: false,
        message: "Account tidak ditemukan atau Anda tidak memiliki hak akses.",
      };
    }

    const gateway = await createGatewayInstance();

    if (!/^wa_[a-f0-9]{12}$/.test(gateway.id)) {
      console.error("Gateway returned an unexpected instance ID.");

      return {
        success: false,
        message: "Gateway mengembalikan identitas instance yang tidak valid.",
      };
    }

    try {
      await prisma.gatewayInstance.create({
        data: {
          accountId: account.id,
          gatewayId: gateway.id,
          name,
          status: gateway.connected
            ? "CONNECTED"
            : gateway.qrAvailable
              ? "QR_PENDING"
              : gateway.connecting
                ? "CONNECTING"
                : "DISCONNECTED",
          isActive: true,
        },
      });
    } catch (databaseError) {
      console.error(
        "Database gagal menyimpan Gateway instance:",
        gateway.id,
        databaseError,
      );

      return {
        success: false,
        message:
          `Gateway berhasil membuat instance ${gateway.id}, tetapi database gagal menyimpannya. Jangan membuat ulang dahulu; hubungi administrator untuk pemeriksaan.`,
      };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/instances");

    return {
      success: true,
      message: `Instance "${name}" berhasil dibuat untuk ${account.name}.`,
    };
  } catch (error) {
    if (error instanceof GatewayApiError) {
      return {
        success: false,
        message: error.message,
      };
    }

    console.error("Create WhatsApp instance error:", error);

    return {
      success: false,
      message: "Gagal membuat instance. Silakan coba kembali.",
    };
  }
}

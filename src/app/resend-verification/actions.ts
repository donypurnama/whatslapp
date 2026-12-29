"use server";

import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  hashRateLimitKey,
} from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/email";
import { headers } from "next/headers";
import { randomBytes, createHash } from "node:crypto";

export type ResendState = {
  success: boolean;
  message: string;
};

export async function resendVerification(
  _previousState: ResendState,
  formData: FormData,
): Promise<ResendState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (
    email.length > 191 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      success: false,
      message: "Masukkan alamat email yang valid.",
    };
  }

  const genericMessage =
    "Jika akun tersedia dan belum terverifikasi, tautan verifikasi akan dikirim ke email Anda.";

  try {
    const requestHeaders = await headers();
    const forwardedFor = requestHeaders.get("x-forwarded-for");
    const realIp = requestHeaders.get("x-real-ip");

    const ip = (
      forwardedFor?.split(",")[0]?.trim() ||
      realIp?.trim() ||
      "unknown"
    ).slice(0, 100);

    const ipLimit = await consumeRateLimit(
      hashRateLimitKey("resend-ip", ip),
      5,
      60 * 60,
    );

    const emailLimit = await consumeRateLimit(
      hashRateLimitKey("resend-email", email),
      3,
      60 * 60,
    );

    if (!ipLimit.allowed || !emailLimit.allowed) {
      return {
        success: true,
        message: genericMessage,
      };
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerifiedAt: true,
        isActive: true,
      },
    });

    if (!user || user.emailVerifiedAt || !user.isActive) {
      return {
        success: true,
        message: genericMessage,
      };
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Simpan token baru tanpa menghapus token lama.
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        token,
      });
    } catch (error) {
      // Pengiriman gagal: hapus token baru saja.
      await prisma.emailVerificationToken.deleteMany({
        where: {
          userId: user.id,
          tokenHash,
          usedAt: null,
        },
      });

      console.error("Resend verification email failed:", error);
      return {
        success: true,
        message: genericMessage,
      };
    }

    // Email berhasil dikirim. Cleanup token lama bersifat terpisah.
    try {
      await prisma.emailVerificationToken.deleteMany({
        where: {
          userId: user.id,
          usedAt: null,
          tokenHash: { not: tokenHash },
        },
      });
    } catch (cleanupError) {
      console.error("Old verification token cleanup failed:", cleanupError);
    }

    return {
      success: true,
      message: genericMessage,
    };
  } catch (error) {
    console.error("Resend verification failed:", error);

    return {
      success: false,
      message: "Permintaan belum dapat diproses. Silakan coba kembali.",
    };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  hashRateLimitKey,
} from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/email";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import {
  createHash,
  randomBytes,
} from "node:crypto";

type RegisterState = {
  success: boolean;
  message: string;
  callbackUrl?: string;
};

function createSlug(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  const suffix = randomBytes(4).toString("hex");

  return `${base || "bisnis"}-${suffix}`;
}

function retryMessage(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));

  return `Terlalu banyak percobaan. Silakan coba kembali dalam sekitar ${minutes} menit.`;
}

export async function registerUser(
  _previousState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const name = String(formData.get("name") ?? "").trim();
  const businessName = String(formData.get("businessName") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(
    formData.get("passwordConfirmation") ?? "",
  );
  const requestedCallback = String(formData.get("callbackUrl") ?? "");
  const callbackUrl = requestedCallback.startsWith("/") && !requestedCallback.startsWith("//") ? requestedCallback : undefined;

  if (!name || name.length > 150) {
    return {
      success: false,
      message: "Nama wajib diisi, maksimal 150 karakter.",
    };
  }

  if (!businessName || businessName.length > 191) {
    return {
      success: false,
      message: "Nama bisnis wajib diisi, maksimal 191 karakter.",
    };
  }

  if (
    email.length > 191 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      success: false,
      message: "Format email tidak valid.",
    };
  }

  if (password.length < 8 || password.length > 72) {
    return {
      success: false,
      message: "Password harus terdiri dari 8 sampai 72 karakter.",
    };
  }

  if (password !== passwordConfirmation) {
    return {
      success: false,
      message: "Konfirmasi password tidak sama.",
    };
  }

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
      hashRateLimitKey("register-ip", ip),
      5,
      60 * 60,
    );

    if (!ipLimit.allowed) {
      return {
        success: false,
        message: retryMessage(ipLimit.retryAfterSeconds),
      };
    }

    const emailLimit = await consumeRateLimit(
      hashRateLimitKey("register-email", email),
      3,
      60 * 60,
    );

    if (!emailLimit.allowed) {
      return {
        success: false,
        message: retryMessage(emailLimit.retryAfterSeconds),
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return {
        success: false,
        message: "Email sudah terdaftar. Silakan login atau gunakan email lain.",
      };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const slug = createSlug(businessName);

    const verificationToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: "ADMIN",
          isActive: true,
        },
      });

      const account = await tx.account.create({
        data: {
          name: businessName,
          slug,
          status: "ACTIVE",
        },
      });

      await tx.accountMember.create({
        data: {
          accountId: account.id,
          userId: createdUser.id,
          role: "OWNER",
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: createdUser.id,
          tokenHash,
          expiresAt,
        },
      });

      return createdUser;
    });

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        token: verificationToken,
        callbackUrl,
      });

      return {
        success: true,
        message:
          "Pendaftaran berhasil. Silakan periksa kotak masuk email Anda untuk memverifikasi akun WhasLap.",
        callbackUrl,
      };
    } catch (emailError) {
      console.error("Registration verification email failed:", emailError);

      return {
        success: true,
        message:
          "Akun berhasil dibuat, tetapi email verifikasi belum berhasil dikirim. Silakan gunakan fitur kirim ulang verifikasi.",
        callbackUrl,
      };
    }
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "Email sudah terdaftar. Silakan gunakan email lain.",
      };
    }

    console.error("Registration failed:", error);

    return {
      success: false,
      message: "Pendaftaran gagal. Silakan coba kembali.",
    };
  }
}

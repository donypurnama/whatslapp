"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

type ActionResult = {
  success: boolean;
  message: string;
};

export async function createAccount(
  _previousState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const session = await auth();

  if (!session?.user?.id || session.user.role !== "SUPER_ADMIN") {
    return { success: false, message: "Anda tidak memiliki akses." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(
    formData.get("passwordConfirmation") ?? ""
  );

  if (!name || name.length > 191) {
    return { success: false, message: "Nama bisnis wajib diisi (maksimal 191 karakter)." };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) {
    return { success: false, message: "Slug tidak valid. Gunakan huruf kecil, angka, dan tanda hubung." };
  }

  if (!ownerName || ownerName.length > 150) {
    return { success: false, message: "Nama Owner wajib diisi (maksimal 150 karakter)." };
  }

  if (
    email.length > 191 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return { success: false, message: "Format email Owner tidak valid." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { email },
      });

      let userId: string;

      if (existingUser) {
        if (!existingUser.isActive) {
          throw new Error("EMAIL_INACTIVE");
        }

        userId = existingUser.id;
      } else {
        if (password.length < 8) {
          throw new Error("PASSWORD_REQUIRED");
        }

        if (password !== passwordConfirmation) {
          throw new Error("PASSWORD_MISMATCH");
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const newUser = await tx.user.create({
          data: {
            name: ownerName,
            email,
            passwordHash,
            role: "ADMIN",
            isActive: true,
          },
        });

        userId = newUser.id;
      }

      const account = await tx.account.create({
        data: {
          name,
          slug,
          status: "ACTIVE",
        },
      });

      await tx.accountMember.create({
        data: {
          accountId: account.id,
          userId,
          role: "OWNER",
        },
      });
    });

    revalidatePath("/dashboard/accounts");

    return {
      success: true,
      message: "Account berhasil dibuat dan Owner berhasil dihubungkan.",
    };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMAIL_INACTIVE") {
        return { success: false, message: "Email tersebut terdaftar tetapi User sedang nonaktif." };
      }

      if (error.message === "PASSWORD_REQUIRED") {
        return { success: false, message: "Email belum terdaftar. Masukkan password awal minimal 8 karakter." };
      }

      if (error.message === "PASSWORD_MISMATCH") {
        return { success: false, message: "Konfirmasi password tidak cocok." };
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "Slug atau email sudah digunakan. Periksa kembali data.",
      };
    }

    console.error("Create account error:", error);

    return {
      success: false,
      message: "Account gagal dibuat. Silakan periksa kembali dan coba lagi.",
    };
  }
}

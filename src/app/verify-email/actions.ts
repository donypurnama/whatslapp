"use server";

import { prisma } from "@/lib/prisma";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";

export async function verifyEmail(token: string, requestedCallbackUrl = "") {
  const callbackUrl = requestedCallbackUrl.startsWith("/") && !requestedCallbackUrl.startsWith("//") ? requestedCallbackUrl : "";
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(token)
  ) {
    redirect("/verify-email?status=invalid");
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const verificationToken =
      await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          usedAt: true,
        },
      });

    if (
      !verificationToken ||
      verificationToken.usedAt ||
      verificationToken.expiresAt <= now
    ) {
      return false;
    }

    const claimed = await tx.emailVerificationToken.updateMany({
      where: {
        id: verificationToken.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        usedAt: now,
      },
    });

    if (claimed.count !== 1) {
      return false;
    }

    await tx.user.update({
      where: { id: verificationToken.userId },
      data: {
        emailVerifiedAt: now,
      },
    });

    return true;
  });

  if (result) {
    redirect(`/verify-email?status=success${callbackUrl ? `&callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`);
  }

  redirect("/verify-email?status=invalid");
}

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: stdin,
  output: stdout,
});

async function askHidden(question) {
  stdout.write(question);

  if (stdin.isTTY) {
    stdin.setRawMode(true);
  }

  let value = "";

  return new Promise((resolve) => {
    const onData = (char) => {
      const key = char.toString();

      if (key === "\r" || key === "\n") {
        if (stdin.isTTY) stdin.setRawMode(false);
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (key === "\u0003") {
        process.exit(1);
      } else if (key === "\u007f") {
        value = value.slice(0, -1);
      } else {
        value += key;
      }
    };

    stdin.on("data", onData);
  });
}

try {
  console.log("\n===== CREATE SUPER ADMIN =====\n");

  const name = (await rl.question("Nama lengkap: ")).trim();
  const email = (await rl.question("Email: ")).trim().toLowerCase();

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Nama atau format email tidak valid.");
  }

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    throw new Error("Email sudah terdaftar. Tidak ada perubahan database.");
  }

  const password = await askHidden("Password (minimal 12 karakter): ");

  if (password.length < 12) {
    throw new Error("Password minimal harus 12 karakter.");
  }

  const confirmation = await askHidden("Ulangi password: ");

  if (password !== confirmation) {
    throw new Error("Password tidak cocok.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });

  console.log("\nSuper Admin berhasil dibuat.");
  console.log(`Email: ${email}`);
  console.log("Password: tidak ditampilkan.");
} catch (error) {
  console.error("\nGagal:", error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await prisma.$disconnect();
}

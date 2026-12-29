import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";

function getEncryptionKey(): Buffer {
  const value = process.env.WEBHOOK_ENCRYPTION_KEY;

  if (!value || !/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error(
      "WEBHOOK_ENCRYPTION_KEY belum valid. Diperlukan 32-byte hexadecimal key.",
    );
  }

  return Buffer.from(value, "hex");
}

export function encryptWebhookSecret(secret: string): string {
  if (!secret || secret.length < 16 || secret.length > 128) {
    throw new Error("Webhook secret harus memiliki panjang 16–128 karakter.");
  }

  const key = getEncryptionKey();
  const iv = randomBytes(12);

  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("hex"),
    authTag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

export function decryptWebhookSecret(encryptedValue: string): string {
  const parts = encryptedValue.split(":");

  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error("Format encrypted webhook secret tidak valid.");
  }

  const [, ivHex, authTagHex, ciphertextHex] = parts;

  if (
    !/^[a-f0-9]{24}$/i.test(ivHex) ||
    !/^[a-f0-9]{32}$/i.test(authTagHex) ||
    !/^(?:[a-f0-9]{2})+$/i.test(ciphertextHex)
  ) {
    throw new Error("Data encrypted webhook secret tidak valid.");
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const ciphertext = Buffer.from(ciphertextHex, "hex");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

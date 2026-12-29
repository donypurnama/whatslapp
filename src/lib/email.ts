import nodemailer from "nodemailer";

type VerificationEmailInput = {
  to: string;
  name: string;
  token: string;
  callbackUrl?: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendVerificationEmail({
  to,
  name,
  token,
  callbackUrl,
}: VerificationEmailInput) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const password = process.env.RESEND_API_KEY;
  const from = process.env.SMTP_FROM;
  const baseUrl = process.env.APP_BASE_URL;

  if (!host || !user || !password || !from || !baseUrl) {
    throw new Error("Email configuration is incomplete.");
  }

  const verificationUrl = new URL("/verify-email", baseUrl);
  verificationUrl.searchParams.set("token", token);
  if (callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")) verificationUrl.searchParams.set("callbackUrl", callbackUrl);

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass: password,
    },
  });

  const safeName = escapeHtml(name);

  await transporter.sendMail({
    from,
    to,
    subject: "Verifikasi Email Akun WhasLap",
    text: [
      `Halo ${name},`,
      "",
      "Terima kasih telah mendaftar di WhasLap.",
      "Silakan verifikasi alamat email Anda melalui tautan berikut:",
      verificationUrl.toString(),
      "",
      "Tautan berlaku selama 24 jam.",
      "Jika Anda tidak merasa mendaftar, abaikan email ini.",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#334155;line-height:1.6">
        <h2 style="color:#159447">Selamat datang di WhasLap</h2>
        <p>Halo ${safeName},</p>
        <p>Terima kasih telah mendaftar. Silakan verifikasi alamat email Anda untuk mengaktifkan akses akun.</p>
        <p style="margin:28px 0">
          <a href="${verificationUrl.toString()}"
             style="background:#25D366;color:#fff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">
            Verifikasi Email
          </a>
        </p>
        <p>Tautan ini berlaku selama 24 jam.</p>
        <p style="font-size:13px;color:#64748b">
          Jika Anda tidak merasa mendaftar, abaikan email ini.
        </p>
        <p>Tim WhasLap</p>
      </div>
    `,
  });
}

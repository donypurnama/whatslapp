import Link from "next/link";
import { Brand } from "@/components/brand";
import { verifyEmail } from "./actions";

export const instant = false;

type Props = {
  searchParams: Promise<{
    token?: string;
    status?: string;
    callbackUrl?: string;
  }>;
};

export default async function VerifyEmailPage({
  searchParams,
}: Props) {
  const params = await searchParams;
  const token = params.token;
  const status = params.status;
  const callbackUrl = params.callbackUrl?.startsWith("/") && !params.callbackUrl.startsWith("//") ? params.callbackUrl : "";

  const validToken =
    typeof token === "string" &&
    /^[a-f0-9]{64}$/i.test(token);

  const success = status === "success";
  const invalid = status === "invalid";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f0fff5] via-white to-[#f5faf7] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-7 flex justify-center">
            <Brand />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Verifikasi Email
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Aktivasi akun WhasLap Anda.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xl shadow-slate-200/50 sm:p-9">
          {success ? (
            <>
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
                ✓
              </div>
              <h2 className="text-lg font-bold text-green-900">
                Email Berhasil Diverifikasi
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Akun WhasLap Anda sudah aktif. Silakan masuk.
              </p>
              <Link
                href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"}
                className="mt-6 inline-flex w-full justify-center rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white hover:bg-[#1db954]"
              >
                Masuk ke WhasLap
              </Link>
            </>
          ) : invalid ? (
            <>
              <h2 className="text-lg font-bold text-slate-900">
                Tautan Tidak Valid
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Tautan verifikasi tidak valid, sudah digunakan, atau telah kedaluwarsa.
              </p>
              <Link
                href="/resend-verification"
                className="mt-6 inline-flex w-full justify-center rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white hover:bg-[#1db954]"
              >
                Kirim Ulang Verifikasi
              </Link>
            </>
          ) : validToken ? (
            <>
              <h2 className="text-lg font-bold text-slate-900">
                Konfirmasi Alamat Email
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Tekan tombol di bawah untuk memverifikasi alamat email Anda.
              </p>
              <form
                action={async () => {
                  "use server";
                  await verifyEmail(token, callbackUrl);
                }}
              >
                <button
                  type="submit"
                  className="mt-6 w-full rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white hover:bg-[#1db954]"
                >
                  Verifikasi Email Saya
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-slate-900">
                Tautan Verifikasi Tidak Ditemukan
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Silakan gunakan tautan yang dikirim ke email Anda.
              </p>
              <Link
                href="/resend-verification"
                className="mt-6 inline-flex w-full justify-center rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white hover:bg-[#1db954]"
              >
                Kirim Ulang Verifikasi
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

import Link from "next/link";
import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; registered?: string; callbackUrl?: string }>;
}) {
  const params = await searchParams;

  async function login(formData: FormData) {
    "use server";

    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: params.callbackUrl?.startsWith("/") && !params.callbackUrl.startsWith("//") ? params.callbackUrl : "/dashboard",
      });
    } catch (error) {
      if (error instanceof AuthError) {
        redirect("/login?error=invalid");
      }
      throw error;
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f0fff5] via-white to-[#f5faf7] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-7 flex justify-center">
            <Brand />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Selamat Datang Kembali
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Masuk ke dashboard pengelolaan WhasLap.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
          {params.registered === "1" && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              Pendaftaran berhasil. Silakan login menggunakan akun Anda.
            </div>
          )}

          {params.error === "invalid" && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              Email atau password salah, atau akun tidak aktif.
            </div>
          )}

          <form action={login} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                Alamat Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                required
                autoComplete="username"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
                placeholder="admin@domain.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                Kata Sandi
              </label>
              <input
                id="password"
                type="password"
                name="password"
                required
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
                placeholder="Masukkan kata sandi"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#25D366] px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-[#1db954] focus:outline-none focus:ring-4 focus:ring-green-100"
            >
              Masuk ke Dashboard
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <p className="text-sm text-slate-500">
              Belum memiliki akun?
            </p>
            <Link
              href={params.callbackUrl ? `/register?callbackUrl=${encodeURIComponent(params.callbackUrl)}` : "/register"}
              className="mt-2 inline-block text-sm font-bold text-[#159447] hover:underline"
            >
              Daftar Sekarang
            </Link>
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-slate-500">
          <Link href="/" className="font-semibold text-[#159447] hover:underline">
            ← Kembali ke halaman utama
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-slate-400">
          © 2026 WhasLap · WhatsApp Gateway Platform
        </p>
      </div>
    </main>
  );
}

import Link from "next/link";
import { Brand } from "@/components/brand";
import { RegisterForm } from "./register-form";

export const instant = false;

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl?.startsWith("/") && !params.callbackUrl.startsWith("//") ? params.callbackUrl : "";
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f0fff5] via-white to-[#f5faf7] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-7 flex justify-center">
            <Brand />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Buat Akun WhasLap
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Daftarkan bisnis Anda dan mulai gunakan WhatsApp Gateway.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
          <RegisterForm callbackUrl={callbackUrl} />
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

import { Brand } from "@/components/brand";
import { ResendForm } from "./resend-form";

export const instant = false;

export default function ResendVerificationPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f0fff5] via-white to-[#f5faf7] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-7 flex justify-center">
            <Brand />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Kirim Ulang Verifikasi
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Masukkan email yang digunakan saat mendaftar.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
          <ResendForm />
        </div>
      </div>
    </main>
  );
}

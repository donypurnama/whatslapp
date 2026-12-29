"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerUser } from "./actions";

const initialState = {
  success: false,
  message: "",
};

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(
    registerUser,
    initialState,
  );

  if (state.success) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
          ✓
        </div>

        <h2 className="text-lg font-bold text-green-900">
          Periksa Email Anda
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-green-800">
          {state.message}
        </p>

        <Link
          href="/resend-verification"
          className="mt-5 inline-flex w-full justify-center rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white transition hover:bg-[#1db954]"
        >
          Kirim Ulang Email Verifikasi
        </Link>

        <p className="mt-4 text-sm text-slate-600">
          Sudah menerima email verifikasi?{" "}
          <Link href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"} className="font-bold text-[#159447] hover:underline">
            Masuk ke WhasLap
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-700">
          Nama Lengkap
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={150}
          autoComplete="name"
          placeholder="Nama Anda"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
        />
      </div>

      <div>
        <label htmlFor="businessName" className="mb-2 block text-sm font-semibold text-slate-700">
          Nama Bisnis
        </label>
        <input
          id="businessName"
          name="businessName"
          type="text"
          required
          maxLength={191}
          autoComplete="organization"
          placeholder="Contoh: Toko Maju Jaya"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
          Alamat Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={191}
          autoComplete="email"
          placeholder="nama@email.com"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
          Kata Sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
        />
      </div>

      <div>
        <label htmlFor="passwordConfirmation" className="mb-2 block text-sm font-semibold text-slate-700">
          Konfirmasi Kata Sandi
        </label>
        <input
          id="passwordConfirmation"
          name="passwordConfirmation"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          placeholder="Ulangi kata sandi"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#25D366] focus:ring-4 focus:ring-green-50"
        />
      </div>

      {state.message && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {state.message}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-[#25D366] px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-[#1db954] focus:outline-none focus:ring-4 focus:ring-green-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Memproses Pendaftaran..." : "Daftar Sekarang"}
      </button>

      <p className="pt-2 text-center text-sm text-slate-500">
        Sudah memiliki akun?{" "}
        <Link href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"} className="font-bold text-[#159447] hover:underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}

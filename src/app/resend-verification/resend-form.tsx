"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  resendVerification,
  type ResendState,
} from "./actions";

const initialState: ResendState = {
  success: false,
  message: "",
};

export function ResendForm() {
  const [state, formAction, pending] = useActionState(
    resendVerification,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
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

      {state.message && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            state.success
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-[#25D366] px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-[#1db954] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Memproses..." : "Kirim Ulang Email Verifikasi"}
      </button>

      <p className="text-center text-sm text-slate-500">
        <Link
          href="/login"
          className="font-bold text-[#159447] hover:underline"
        >
          Kembali ke halaman login
        </Link>
      </p>
    </form>
  );
}

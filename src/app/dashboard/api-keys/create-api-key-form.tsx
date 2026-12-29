"use client";

import { useActionState, useState } from "react";
import { createApiKey } from "./actions";

const initialState = {
  success: false,
  message: "",
  apiKey: undefined as string | undefined,
};

export function CreateApiKeyForm({
  selectedAccountId,
}: {
  selectedAccountId: string;
}) {
  const [state, formAction, pending] = useActionState(
    createApiKey,
    initialState,
  );

  const [copied, setCopied] = useState(false);

  async function copyApiKey() {
    if (!state.apiKey) return;

    try {
      await navigator.clipboard.writeText(state.apiKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">
        Buat API Key Baru
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Gunakan API Key untuk menghubungkan aplikasi Anda dengan WhasLap.
      </p>

      <form action={formAction} className="mt-5 space-y-4">
        <input
          type="hidden"
          name="accountId"
          value={selectedAccountId}
        />

        <div>
          <label
            htmlFor="api-key-name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Nama API Key
          </label>
          <input
            id="api-key-name"
            name="name"
            type="text"
            required
            maxLength={100}
            placeholder="Contoh: Website Toko Online"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />
        </div>

        <div>
          <label
            htmlFor="api-key-expiration"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Tanggal Kedaluwarsa
          </label>
          <input
            id="api-key-expiration"
            name="expiresAt"
            type="date"
            min={new Date().toLocaleDateString("en-CA", {
              timeZone: "Asia/Jakarta",
            })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />
          <p className="mt-1 text-xs text-slate-400">
            Kosongkan jika API Key tidak memiliki tanggal kedaluwarsa.
          </p>
        </div>

        {state.message && (
          <div
            className={`rounded-lg px-4 py-3 text-sm ${
              state.success
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {state.message}
          </div>
        )}

        {state.apiKey && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">
              Simpan API Key Anda Sekarang
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Secret ini hanya ditampilkan saat pembuatan. WhasLap tidak
              menyimpan secret dalam bentuk aslinya.
            </p>

            <input
              type="text"
              readOnly
              value={state.apiKey}
              className="mt-3 w-full rounded-lg border border-amber-200 bg-white px-3 py-2.5 font-mono text-xs text-slate-800"
            />

            <button
              type="button"
              onClick={copyApiKey}
              className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
            >
              {copied ? "Berhasil Disalin" : "Salin API Key"}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={pending || !selectedAccountId}
          className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Membuat API Key..." : "Buat API Key"}
        </button>
      </form>
    </section>
  );
}

"use client";

import { useActionState, useEffect, useState } from "react";
import { createAccount } from "./actions";

const initialState = {
  success: false,
  message: "",
};

export function CreateAccountDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    createAccount,
    initialState
  );
  const [businessName, setBusinessName] = useState("");

  const generatedSlug = businessName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      setBusinessName("");
    }
  }, [state.success]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
      >
        <span className="text-lg leading-none">+</span>
        Create Account
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create Account
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Daftarkan bisnis dan hubungkan pemilik akun.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <form action={formAction} className="space-y-5 p-6">
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  Informasi Bisnis
                </h3>

                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Nama Bisnis
                </label>
                <input
                  name="name"
                  required
                  maxLength={191}
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  placeholder="Contoh: Toko Maju Jaya"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />

                <label className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">
                  Account Slug
                </label>
                <input
                  name="slug"
                  required
                  maxLength={100}
                  defaultValue=""
                  key={generatedSlug}
                  value={generatedSlug}
                  readOnly
                  placeholder="slug-bisnis"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 outline-none"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Slug dibuat otomatis dari nama bisnis.
                </p>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  Informasi Owner
                </h3>

                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Nama Owner
                </label>
                <input
                  name="ownerName"
                  required
                  maxLength={150}
                  placeholder="Nama lengkap pemilik bisnis"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />

                <label className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">
                  Email Owner
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={191}
                  placeholder="owner@bisnis.com"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />

                <div className="mt-4 rounded-lg bg-green-50 p-3 text-xs leading-relaxed text-green-800">
                  Jika email sudah terdaftar, User tersebut akan langsung
                  dihubungkan sebagai Owner tanpa mengubah password. Jika
                  email baru, isi password awal di bawah.
                </div>

                <label className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">
                  Password Awal
                </label>
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter (untuk email baru)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />

                <label className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">
                  Konfirmasi Password
                </label>
                <input
                  name="passwordConfirmation"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Ulangi password awal"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {state.message && (
                <div
                  className={`rounded-lg p-3 text-sm ${
                    state.success
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {state.message}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending || !generatedSlug}
                  className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? "Menyimpan..." : "Simpan Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

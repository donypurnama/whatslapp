"use client";

import { useActionState } from "react";
import { createInstance } from "./actions";

type AccountOption = {
  id: string;
  name: string;
};

const initialState = {
  success: false,
  message: "",
};

export function CreateInstanceForm({
  accounts,
  selectedAccountId,
}: {
  accounts: AccountOption[];
  selectedAccountId: string;
}) {
  const [state, formAction, pending] = useActionState(
    createInstance,
    initialState,
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">
        Tambah WhatsApp Instance
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Buat instance baru untuk menghubungkan nomor WhatsApp bisnis.
      </p>

      <form action={formAction} className="mt-5 space-y-4">
        <input
          type="hidden"
          name="accountId"
          value={selectedAccountId}
        />

        <div>
          <label
            htmlFor="instance-name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Nama Instance
          </label>
          <input
            id="instance-name"
            name="name"
            type="text"
            required
            maxLength={100}
            placeholder="Contoh: WhatsApp Customer Service"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />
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

        <button
          type="submit"
          disabled={pending || !selectedAccountId}
          className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Membuat instance..." : "Buat Instance"}
        </button>
      </form>
    </section>
  );
}

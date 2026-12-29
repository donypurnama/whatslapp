"use client";

import { useState } from "react";
import { revokeApiKey } from "./actions";

type ApiKeyItem = {
  id: string;
  name: string;
  prefix: string;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
};

export function ApiKeyList({
  accountId,
  apiKeys,
  canManage,
}: {
  accountId: string;
  apiKeys: ApiKeyItem[];
  canManage: boolean;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function formatDate(value: string | null) {
    if (!value) return "-";

    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(value));
  }

  async function handleRevoke(apiKeyId: string) {
    const confirmed = window.confirm(
      "Apakah Anda yakin ingin mencabut API Key ini? Aplikasi yang menggunakan key tersebut tidak akan bisa mengakses API setelah pencabutan."
    );

    if (!confirmed) return;

    setPendingId(apiKeyId);
    setError("");

    try {
      const formData = new FormData();
      formData.set("accountId", accountId);
      formData.set("apiKeyId", apiKeyId);

      await revokeApiKey(formData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mencabut API Key."
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="font-bold text-slate-900">
          Daftar API Keys
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          API Key yang terdaftar pada Account ini.
        </p>
      </div>

      {error && (
        <div className="m-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {apiKeys.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="font-semibold text-slate-700">
            Belum ada API Key
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Buat API Key pertama untuk menghubungkan aplikasi Anda dengan WhasLap.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-4">Nama / Prefix</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">Dibuat</th>
                <th className="px-4 py-4">Kedaluwarsa</th>
                <th className="px-4 py-4">Terakhir Digunakan</th>
                {canManage && (
                  <th className="px-5 py-4">Aksi</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {apiKeys.map((apiKey) => {
                const expired =
                  apiKey.expiresAt !== null &&
                  new Date(apiKey.expiresAt).getTime() <= Date.now();

                const status = apiKey.revokedAt
                  ? "Dicabut"
                  : expired
                    ? "Kedaluwarsa"
                    : "Aktif";

                const statusStyle = apiKey.revokedAt || expired
                  ? "bg-red-50 text-red-700"
                  : "bg-green-50 text-green-700";

                return (
                  <tr key={apiKey.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {apiKey.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-400">
                        {apiKey.prefix}...
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle}`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {formatDate(apiKey.createdAt)}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {formatDate(apiKey.expiresAt)}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {formatDate(apiKey.lastUsedAt)}
                    </td>

                    {canManage && (
                      <td className="px-5 py-4">
                        {!apiKey.revokedAt && (
                          <button
                            type="button"
                            disabled={pendingId === apiKey.id}
                            onClick={() => handleRevoke(apiKey.id)}
                            className="text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            {pendingId === apiKey.id
                              ? "Memproses..."
                              : "Revoke"}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

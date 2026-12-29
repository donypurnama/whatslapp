"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Account = {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  membersCount: number;
  instancesCount: number;
  apiKeysCount: number;
};

export function AccountsTable({ accounts }: { accounts: Account[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredAccounts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesSearch =
        !keyword ||
        account.name.toLowerCase().includes(keyword) ||
        account.slug.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || account.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [accounts, search, statusFilter]);

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(new Date(value));
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Daftar Account
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Menampilkan {filteredAccounts.length} dari {accounts.length} akun.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau slug..."
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-100 sm:w-64"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-green-500"
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </div>
      </div>

      {filteredAccounts.length === 0 ? (
        <div className="px-5 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-400">
            ▣
          </div>
          <h3 className="mt-4 text-sm font-bold text-slate-800">
            {accounts.length === 0
              ? "Belum ada Account"
              : "Account tidak ditemukan"}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {accounts.length === 0
              ? "Akun bisnis yang dibuat nantinya akan ditampilkan di sini."
              : "Coba ubah kata kunci pencarian atau filter status."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-4">Account</th>
                <th className="px-4 py-4">Anggota</th>
                <th className="px-4 py-4">Instances</th>
                <th className="px-4 py-4">API Keys</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-5 py-4">Dibuat</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredAccounts.map((account) => (
                <tr key={account.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <Link
                      href={`/dashboard/accounts/${account.id}`}
                      className="text-sm font-semibold text-slate-800 transition hover:text-green-700"
                    >
                      {account.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-400">
                      {account.slug}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-sm text-slate-600">
                    {account.membersCount}
                  </td>

                  <td className="px-4 py-4 text-sm text-slate-600">
                    {account.instancesCount}
                  </td>

                  <td className="px-4 py-4 text-sm text-slate-600">
                    {account.apiKeysCount}
                  </td>

                  <td className="px-4 py-4">
                    {account.status === "ACTIVE" ? (
                      <span className="inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                        Aktif
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                        Suspended
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-500">
                    {formatDate(account.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-slate-100 px-5 py-4">
        <p className="text-xs text-slate-400">
          Data Account WhasLap · Diperbarui berdasarkan database
        </p>
      </div>
    </section>
  );
}

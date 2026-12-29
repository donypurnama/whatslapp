import { notFound } from "next/navigation";

import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";

import { CreateApiKeyForm } from "./create-api-key-form";
import { ApiKeyList } from "./api-key-list";

type Props = {
  searchParams: Promise<{
    accountId?: string;
  }>;
};

export default async function ApiKeysPage({ searchParams }: Props) {
  const access = await getDashboardAccess();

  if (!access) {
    notFound();
  }

  const params = await searchParams;

  const accounts = access.isSuperAdmin
    ? await prisma.account.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      })
    : access.memberships.map((membership) => ({
        id: membership.account.id,
        name: membership.account.name,
      }));

  const requestedAccount = accounts.find(
    (account) => account.id === params.accountId,
  );

  const selectedAccount =
    requestedAccount ??
    (accounts.length === 1 ? accounts[0] : null);

  const membership = selectedAccount
    ? access.memberships.find(
        (item) => item.account.id === selectedAccount.id,
      )
    : null;

  const canManageApiKeys =
    access.isSuperAdmin ||
    membership?.role === "OWNER" ||
    membership?.role === "ADMIN" ||
    membership?.role === "DEVELOPER";

  const apiKeys = selectedAccount
    ? await prisma.apiKey.findMany({
        where: {
          accountId: selectedAccount.id,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          prefix: true,
          expiresAt: true,
          revokedAt: true,
          lastUsedAt: true,
          createdAt: true,
        },
      })
    : [];

  const serializedApiKeys = apiKeys.map((apiKey) => ({
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    expiresAt: apiKey.expiresAt?.toISOString() ?? null,
    revokedAt: apiKey.revokedAt?.toISOString() ?? null,
    lastUsedAt: apiKey.lastUsedAt?.toISOString() ?? null,
    createdAt: apiKey.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <h1 className="text-2xl font-extrabold text-slate-900">
          API Keys
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Kelola kredensial untuk menghubungkan aplikasi Anda dengan WhasLap API.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="account-selector"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Account
            </label>

            {accounts.length === 0 ? (
              <p className="text-sm text-amber-700">
                Belum ada Account aktif yang dapat diakses.
              </p>
            ) : (
              <form action="/dashboard/api-keys" method="get">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    id="account-selector"
                    name="accountId"
                    defaultValue={selectedAccount?.id ?? ""}
                    required
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  >
                    <option value="" disabled>
                      Pilih Account
                    </option>

                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Pilih Account
                  </button>
                </div>
              </form>
            )}
          </div>

          {selectedAccount && (
            <div className="text-sm text-slate-500">
              Total API Key:{" "}
              <span className="font-bold text-slate-900">
                {apiKeys.length}
              </span>
            </div>
          )}
        </div>
      </section>

      {!selectedAccount ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <h2 className="font-bold text-slate-800">
            Pilih Account terlebih dahulu
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Daftar API Key akan ditampilkan sesuai Account yang dipilih.
          </p>
        </section>
      ) : (
        <>
          {canManageApiKeys ? (
            <CreateApiKeyForm
              selectedAccountId={selectedAccount.id}
            />
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Role Anda hanya memiliki akses untuk melihat API Key.
              Hubungi Account Owner atau Administrator untuk membuat
              maupun mencabut API Key.
            </div>
          )}

          <ApiKeyList
            accountId={selectedAccount.id}
            apiKeys={serializedApiKeys}
            canManage={canManageApiKeys}
          />
        </>
      )}
    </div>
  );
}

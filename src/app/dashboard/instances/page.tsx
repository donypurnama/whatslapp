import Link from "next/link";
import { notFound } from "next/navigation";
import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";
import { CreateInstanceForm } from "./create-instance-form";

export const instant = false;

type Props = {
  searchParams: Promise<{
    accountId?: string;
  }>;
};

const statusLabels: Record<string, string> = {
  CREATING: "Membuat instance",
  CONNECTED: "Terhubung",
  DISCONNECTED: "Terputus",
  QR_PENDING: "Menunggu scan QR",
  CONNECTING: "Menghubungkan",
  LOGGED_OUT: "Logout",
  ERROR: "Error",
};

const statusStyles: Record<string, string> = {
  CREATING: "bg-blue-50 text-blue-700",
  CONNECTED: "bg-green-50 text-green-700",
  DISCONNECTED: "bg-slate-100 text-slate-600",
  QR_PENDING: "bg-amber-50 text-amber-700",
  CONNECTING: "bg-blue-50 text-blue-700",
  LOGGED_OUT: "bg-red-50 text-red-700",
  ERROR: "bg-red-50 text-red-700",
};

export default async function InstancesPage({ searchParams }: Props) {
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

  const canManageInstances =
    access.isSuperAdmin ||
    membership?.role === "OWNER" ||
    membership?.role === "ADMIN" ||
    membership?.role === "DEVELOPER";

  const instances = selectedAccount
    ? await prisma.gatewayInstance.findMany({
        where: {
          accountId: selectedAccount.id,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          phoneNumber: true,
          status: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      })
    : [];

  const formatDate = (value: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(value);

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <h1 className="text-2xl font-extrabold text-slate-900">
          WhatsApp Instances
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Kelola koneksi nomor WhatsApp dan instance Gateway milik Account Anda.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
              <form action="/dashboard/instances" method="get">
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
              Total instance:{" "}
              <span className="font-bold text-slate-900">
                {instances.length}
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
            Daftar instance akan ditampilkan sesuai Account yang dipilih.
          </p>
        </section>
      ) : (
        <>
          {canManageInstances && (
            <CreateInstanceForm
              accounts={accounts}
              selectedAccountId={selectedAccount.id}
            />
          )}

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-bold text-slate-900">
                Daftar Instance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Instance untuk {selectedAccount.name}.
              </p>
            </div>

            {instances.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <p className="font-semibold text-slate-700">
                  Belum ada WhatsApp Instance
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Buat instance pertama untuk mulai menghubungkan nomor WhatsApp.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-4">Nama Instance</th>
                      <th className="px-4 py-4">Nomor WhatsApp</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-5 py-4">Dibuat</th>
                      <th className="px-5 py-4">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {instances.map((instance) => (
                      <tr key={instance.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800">
                            {instance.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            ID: {instance.id}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {instance.phoneNumber ?? "Belum tersedia"}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              statusStyles[instance.status] ??
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {statusLabels[instance.status] ?? instance.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(instance.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <Link
                            href={`/dashboard/instances/${instance.id}`}
                            className="text-sm font-semibold text-green-700 hover:text-green-800"
                          >
                            Detail →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <div>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-green-700 hover:text-green-800"
        >
          ← Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}

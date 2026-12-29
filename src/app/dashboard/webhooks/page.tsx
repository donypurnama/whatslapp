import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDashboardAccess } from "@/lib/account-access";
import { WebhookConfigForm } from "./webhook-config-form";

type PageProps = {
  searchParams: Promise<{
    accountId?: string;
  }>;
};

const MANAGER_ROLES = ["OWNER", "ADMIN", "DEVELOPER"];

export default async function WebhooksPage({ searchParams }: PageProps) {
  const access = await getDashboardAccess();

  if (!access) {
    redirect("/login");
  }

  const params = await searchParams;

  const accounts = access.isSuperAdmin
    ? await prisma.account.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
        },
        orderBy: { name: "asc" },
      })
    : access.memberships.map((membership) => ({
        id: membership.account.id,
        name: membership.account.name,
      }));

  const selectedAccount = accounts.find(
    (account) => account.id === params.accountId,
  ) ?? accounts[0] ?? null;

  const selectedMembership = access.isSuperAdmin
    ? null
    : access.memberships.find(
        (membership) => membership.account.id === selectedAccount?.id,
      );

  const canManageWebhooks =
    access.isSuperAdmin ||
    MANAGER_ROLES.includes(selectedMembership?.role ?? "");

  const instances = selectedAccount
    ? await prisma.gatewayInstance.findMany({
        where: {
          accountId: selectedAccount.id,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          gatewayId: true,
          phoneNumber: true,
          status: true,
          webhookConfig: {
            select: {
              url: true,
              isEnabled: true,
              updatedAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const activeWebhookCount = instances.filter(
    (instance) => instance.webhookConfig?.isEnabled,
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Webhook Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur endpoint untuk menerima notifikasi pesan WhatsApp masuk
          dari setiap instance.
        </p>
      </div>

      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <h2 className="text-sm font-semibold text-green-900">
          Tentang Webhook WhasLap
        </h2>
        <p className="mt-1 text-sm text-green-800">
          Webhook mengirimkan event secara otomatis ke aplikasi Anda
          ketika ada pesan WhatsApp masuk. Saat ini event yang tersedia
          adalah message.received. Endpoint harus menggunakan HTTPS
          pada port 443.
        </p>
      </div>

      {accounts.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <form
            method="GET"
            action="/dashboard/webhooks"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="accountId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Account
              </label>
              <select
                id="accountId"
                name="accountId"
                defaultValue={selectedAccount?.id ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-900"
            >
              Tampilkan
            </button>
          </form>
        </div>
      )}

      {selectedAccount && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Account</p>
            <p className="mt-1 font-semibold text-slate-900">
              {selectedAccount.name}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Total Instance</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {instances.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Webhook Aktif</p>
            <p className="mt-1 text-2xl font-bold text-green-700">
              {activeWebhookCount}
            </p>
          </div>
        </div>
      )}

      {!selectedAccount ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="font-semibold text-slate-800">
            Belum ada Account
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Account aktif diperlukan sebelum Anda dapat mengatur Webhook.
          </p>
        </div>
      ) : instances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="font-semibold text-slate-800">
            Belum ada WhatsApp Instance
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Buat WhatsApp Instance terlebih dahulu melalui menu Instances.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Konfigurasi Instance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {canManageWebhooks
                ? "Anda dapat mengatur dan menonaktifkan Webhook."
                : "Anda memiliki akses baca saja. Hubungi administrator Account untuk mengubah konfigurasi."}
            </p>
          </div>

          {instances.map((instance) => (
            <WebhookConfigForm
              key={instance.id}
              canManage={canManageWebhooks}
              instance={{
                ...instance,
                webhookConfig: instance.webhookConfig
                  ? {
                      ...instance.webhookConfig,
                      updatedAt: instance.webhookConfig.updatedAt.toISOString(),
                    }
                  : null,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

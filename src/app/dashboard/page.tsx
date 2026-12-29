import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";

type Statistics = {
  title: string;
  value: number;
  description: string;
};

function StatisticsCards({ statistics }: { statistics: Statistics[] }) {
  return (
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {statistics.map((item) => (
        <div
          key={item.title}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-500">{item.title}</p>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {item.value.toLocaleString("id-ID")}
          </p>
          <p className="mt-2 text-xs text-slate-400">{item.description}</p>
        </div>
      ))}
    </section>
  );
}

export default async function DashboardPage() {
  const access = await getDashboardAccess();

  if (!access) {
    return null;
  }

  const isSuperAdmin = access.isSuperAdmin;

  const statistics: Statistics[] = isSuperAdmin
    ? await Promise.all([
        prisma.account.count().then((value) => ({
          title: "Total Akun",
          value,
          description: "Akun pelanggan terdaftar",
        })),
        prisma.gatewayInstance.count().then((value) => ({
          title: "WhatsApp Instances",
          value,
          description: "Instance terdaftar di WhasLap",
        })),
        prisma.apiKey.count({ where: { revokedAt: null } }).then((value) => ({
          title: "API Keys Aktif",
          value,
          description: "Kredensial API yang belum dicabut",
        })),
        prisma.webhookConfig.count({ where: { isEnabled: true } }).then((value) => ({
          title: "Webhook Aktif",
          value,
          description: "Konfigurasi webhook aktif",
        })),
      ])
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Ringkasan Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {isSuperAdmin
            ? "Pantau statistik platform WhatsApp Gateway WhasLap."
            : "Pantau koneksi dan integrasi WhatsApp pada akun Anda."}
        </p>
      </section>

      {isSuperAdmin ? (
        <StatisticsCards statistics={statistics} />
      ) : (
        <section className="space-y-6">
          {access.memberships.map(async (membership) => {
            const accountId = membership.account.id;

            const [instanceCount, apiKeyCount, webhookCount] =
              await Promise.all([
                prisma.gatewayInstance.count({ where: { accountId } }),
                prisma.apiKey.count({
                  where: { accountId, revokedAt: null },
                }),
                prisma.webhookConfig.count({
                  where: {
                    isEnabled: true,
                    instance: { accountId },
                  },
                }),
              ]);

            return (
              <div
                key={membership.account.id}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  {membership.account.name}
                </h2>
                <StatisticsCards
                  statistics={[
                    {
                      title: "WhatsApp Instances",
                      value: instanceCount,
                      description: "Instance pada akun ini",
                    },
                    {
                      title: "API Keys Aktif",
                      value: apiKeyCount,
                      description: "Kredensial API belum dicabut",
                    },
                    {
                      title: "Webhook Aktif",
                      value: webhookCount,
                      description: "Webhook yang diaktifkan",
                    },
                  ]}
                />
              </div>
            );
          })}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-xl text-[#159447]">
            ✓
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Selamat datang di WhasLap
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Infrastruktur WhatsApp Gateway dan integrasi API.
            </p>
          </div>
        </div>
        <p className="mt-5 text-sm leading-7 text-slate-600">
          WhasLap menyediakan koneksi WhatsApp melalui API untuk kebutuhan
          notifikasi, OTP, transaksi, dan integrasi sistem bisnis Anda.
        </p>
      </section>
    </div>
  );
}

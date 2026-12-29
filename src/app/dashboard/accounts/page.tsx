import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/account-access";
import { AccountsTable } from "./accounts-table";
import { CreateAccountDialog } from "./create-account-dialog";

export const instant = false;

export default async function AccountsPage() {
  await requireSuperAdmin();
  const [accounts, totalAccounts, activeAccounts, suspendedAccounts] =
    await Promise.all([
      prisma.account.findMany({
        orderBy: {
          createdAt: "desc",
        },
        include: {
          _count: {
            select: {
              members: true,
              instances: true,
              apiKeys: true,
            },
          },
        },
      }),

      prisma.account.count(),

      prisma.account.count({
        where: { status: "ACTIVE" },
      }),

      prisma.account.count({
        where: { status: "SUSPENDED" },
      }),
    ]);

  const accountData = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    slug: account.slug,
    status: account.status,
    createdAt: account.createdAt.toISOString(),
    membersCount: account._count.members,
    instancesCount: account._count.instances,
    apiKeysCount: account._count.apiKeys,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Account Management
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Kelola seluruh akun bisnis yang menggunakan platform WhasLap.
            </p>
          </div>
          <CreateAccountDialog />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Account"
          value={totalAccounts}
          description="Seluruh akun terdaftar"
        />

        <SummaryCard
          title="Account Aktif"
          value={activeAccounts}
          description="Akun yang dapat menggunakan platform"
        />

        <SummaryCard
          title="Account Suspended"
          value={suspendedAccounts}
          description="Akun yang sedang ditangguhkan"
        />
      </section>

      <AccountsTable accounts={accountData} />
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-3 text-3xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

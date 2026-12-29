import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/account-access";
import { notFound } from "next/navigation";
import Link from "next/link";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AccountDetailPage({ params }: Props) {
  await requireSuperAdmin();
  const { id } = await params;

  const account = await prisma.account.findUnique({
    where: { id },
    include: {
      members: {
        orderBy: { createdAt: "asc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              isActive: true,
            },
          },
        },
      },
      _count: {
        select: {
          members: true,
          instances: true,
          apiKeys: true,
          requestLogs: true,
        },
      },
    },
  });

  if (!account) notFound();

  const owner = account.members.find(
    (member) => member.role === "OWNER"
  );

  const formatDate = (value: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(value);

  const roleLabels: Record<string, string> = {
    OWNER: "Owner",
    ADMIN: "Admin",
    DEVELOPER: "Developer",
    VIEWER: "Viewer",
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <Link
          href="/dashboard/accounts"
          className="text-sm font-medium text-green-700 hover:text-green-800"
        >
          ← Kembali ke Account Management
        </Link>
      </div>

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {account.name}
            </h1>
            <StatusBadge status={account.status} />
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Detail dan pengelolaan Account WhasLap.
          </p>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600">
          {account.slug}
        </span>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Total Anggota" value={account._count.members} />
        <SummaryCard title="WhatsApp Instances" value={account._count.instances} />
        <SummaryCard title="API Keys" value={account._count.apiKeys} />
        <SummaryCard title="Request Logs" value={account._count.requestLogs} />
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Informasi Account
          </h2>

          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <InfoItem label="Nama Bisnis" value={account.name} />
            <InfoItem label="Account Slug" value={account.slug} />
            <InfoItem
              label="Status"
              value={account.status === "ACTIVE" ? "Aktif" : "Suspended"}
            />
            <InfoItem
              label="Tanggal Dibuat"
              value={formatDate(account.createdAt)}
            />
            <InfoItem
              label="Terakhir Diperbarui"
              value={formatDate(account.updatedAt)}
            />
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Pemilik Account
          </h2>

          {owner ? (
            <div className="mt-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-lg font-bold text-green-700">
                {owner.user.name.charAt(0).toUpperCase()}
              </div>
              <p className="mt-3 font-bold text-slate-900">
                {owner.user.name}
              </p>
              <p className="mt-1 break-all text-sm text-slate-500">
                {owner.user.email}
              </p>
              <div className="mt-3">
                <RoleBadge role="OWNER" />
              </div>
              <p className="mt-4 text-xs text-slate-400">
                Status User: {owner.user.isActive ? "Aktif" : "Nonaktif"}
              </p>
            </div>
          ) : (
            <p className="mt-5 text-sm text-amber-600">
              Account ini belum memiliki Owner.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-base font-bold text-slate-900">
            Anggota Account
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Daftar User yang terhubung dengan Account ini.
          </p>
        </div>

        {account.members.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">
            Belum ada anggota.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Nama Anggota</th>
                  <th className="px-4 py-4">Email</th>
                  <th className="px-4 py-4">Global Role</th>
                  <th className="px-4 py-4">Account Role</th>
                  <th className="px-5 py-4">Status User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {account.members.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {member.user.name}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">
                      {member.user.email}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">
                      {member.user.role}
                    </td>
                    <td className="px-4 py-4">
                      <RoleBadge role={member.role} />
                    </td>
                    <td className="px-5 py-4 text-sm">
                      <span className={member.user.isActive ? "text-green-700" : "text-red-600"}>
                        {member.user.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-400">
        Account ID: {account.id}
      </p>
    </div>
  );
}

function SummaryCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-3 text-3xl font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className="mt-1 break-all text-sm font-semibold text-slate-800">
        {value}
      </dd>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    OWNER: "bg-green-50 text-green-700",
    ADMIN: "bg-blue-50 text-blue-700",
    DEVELOPER: "bg-violet-50 text-violet-700",
    VIEWER: "bg-slate-100 text-slate-600",
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[role] ?? styles.VIEWER}`}>
      {role}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
      status === "ACTIVE"
        ? "bg-green-50 text-green-700"
        : "bg-red-50 text-red-700"
    }`}>
      {status === "ACTIVE" ? "Aktif" : "Suspended"}
    </span>
  );
}

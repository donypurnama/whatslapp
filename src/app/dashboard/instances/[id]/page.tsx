import Link from "next/link";
import { notFound } from "next/navigation";
import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";
import { InstanceControls } from "../instance-controls";

type Props = {
  params: Promise<{ id: string }>;
};

const MANAGER_ROLES = ["OWNER", "ADMIN", "DEVELOPER"];

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(value);
}

export default async function InstanceDetailPage({ params }: Props) {
  const access = await getDashboardAccess();

  if (!access) {
    notFound();
  }

  const { id } = await params;

  const instance = await prisma.gatewayInstance.findFirst({
    where: {
      id,
      account: { status: "ACTIVE" },
    },
    include: {
      account: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!instance) {
    notFound();
  }

  const membership = access.memberships.find(
    (item) => item.account.id === instance.accountId,
  );

  if (!access.isSuperAdmin && !membership) {
    notFound();
  }

  const canManage =
    access.isSuperAdmin ||
    MANAGER_ROLES.includes(membership?.role ?? "");

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <section>
        <Link
          href={`/dashboard/instances?accountId=${encodeURIComponent(instance.accountId)}`}
          className="text-sm font-medium text-green-700 hover:text-green-800"
        >
          ← Kembali ke Daftar Instance
        </Link>

        <div className="mt-5">
          <p className="text-sm font-medium text-green-700">
            {instance.account.name}
          </p>

          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {instance.name}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Detail koneksi WhatsApp Gateway.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">
          Informasi Instance
        </h2>

        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              Nama Instance
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-800">
              {instance.name}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              Nomor WhatsApp
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-800">
              {instance.phoneNumber ?? "Belum terhubung"}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              ID Instance
            </dt>
            <dd className="mt-1 break-all font-mono text-sm text-slate-700">
              {instance.id}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              Dibuat
            </dt>
            <dd className="mt-1 text-sm text-slate-700">
              {formatDate(instance.createdAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              Terakhir diperbarui
            </dt>
            <dd className="mt-1 text-sm text-slate-700">
              {formatDate(instance.updatedAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">
              Status Pengelolaan
            </dt>
            <dd className="mt-1 text-sm text-slate-700">
              {instance.isActive ? "Aktif" : "Dinonaktifkan"}
            </dd>
          </div>
        </dl>
      </section>

      <InstanceControls
        instanceId={instance.id}
        canManage={canManage}
        initialStatus={instance.status}
      />
    </div>
  );
}

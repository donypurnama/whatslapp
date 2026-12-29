import { redirect } from "next/navigation";
import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";
import { revokeConnectedApp } from "./actions";

export const instant = false;

export default async function ConnectedAppsPage() {
  const access = await getDashboardAccess();
  if (!access) redirect("/login");
  const accountIds = access.isSuperAdmin ? undefined : access.memberships.map((item) => item.account.id);
  const grants = await prisma.clientAppGrant.findMany({ where: { revokedAt: null, instance: { accountId: accountIds ? { in: accountIds } : undefined } }, include: { clientApp: { select: { name: true } }, instance: { select: { id: true, name: true, phoneNumber: true } } }, orderBy: { createdAt: "desc" } });
  return <div className="mx-auto max-w-4xl space-y-6"><header><p className="text-sm font-semibold text-green-700">Integrasi</p><h1 className="mt-1 text-3xl font-extrabold">Aplikasi terhubung</h1><p className="mt-2 text-slate-600">Cabut akses aplikasi yang tidak lagi Anda gunakan.</p></header>
    <div className="space-y-3">{grants.map((grant) => <article key={grant.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5"><div><h2 className="font-bold">{grant.clientApp.name}</h2><p className="mt-1 text-sm text-slate-600">{grant.instance.name} · {grant.instance.phoneNumber ?? "Nomor tidak diketahui"}</p></div><form action={revokeConnectedApp}><input type="hidden" name="grantId" value={grant.id} /><button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">Cabut akses</button></form></article>)}{!grants.length && <p className="rounded-xl border bg-white p-6 text-slate-600">Belum ada aplikasi yang terhubung.</p>}</div>
  </div>;
}

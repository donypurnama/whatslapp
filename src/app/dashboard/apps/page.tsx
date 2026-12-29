import { redirect } from "next/navigation";
import { getDashboardAccess } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";
import { AppManager } from "./app-manager";

export const instant = false;

export default async function AppsPage() {
  const access = await getDashboardAccess();
  if (!access) redirect("/login");
  const accountIds = access.isSuperAdmin ? undefined : access.memberships.map((membership) => membership.account.id);
  const [accounts, apps] = await Promise.all([
    prisma.account.findMany({ where: { status: "ACTIVE", ...(accountIds ? { id: { in: accountIds } } : {}) }, select: { id: true, name: true } }),
    prisma.clientApp.findMany({ where: { ...(accountIds ? { ownerAccountId: { in: accountIds } } : {}), ownerUserId: access.user.id }, include: { ownerAccount: { select: { name: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  return <div className="mx-auto max-w-5xl space-y-6">
    <header><p className="text-sm font-semibold text-green-700">Integrasi</p><h1 className="mt-1 text-3xl font-extrabold text-slate-900">Aplikasi</h1><p className="mt-2 text-slate-600">Daftarkan aplikasi yang akan memakai alur Connect WhasLap.</p></header>
    <AppManager accounts={accounts} apps={apps.map((app) => ({ id: app.id, name: app.name, clientId: app.clientId, redirectUris: app.redirectUris, accountName: app.ownerAccount.name }))} />
  </div>;
}

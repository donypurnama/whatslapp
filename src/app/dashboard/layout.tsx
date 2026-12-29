import { redirect } from "next/navigation";
import { getDashboardAccess } from "@/lib/account-access";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await getDashboardAccess();

  if (!access) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <div className="hidden lg:block">
        <Sidebar isSuperAdmin={access.isSuperAdmin} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          name={access.user.name ?? "Administrator"}
          email={access.user.email ?? ""}
        />

        <main className="flex-1 p-5 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Brand } from "@/components/brand";

type SidebarProps = {
  isSuperAdmin: boolean;
};

const customerNavigation = [
  {
    label: "RINGKASAN",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: "▦" },
    ],
  },
  {
    label: "WHATSAPP GATEWAY",
    items: [
      { name: "Instances", href: "/dashboard/instances", icon: "▣" },
      { name: "API Keys", href: "/dashboard/api-keys", icon: "⌘" },
      { name: "Webhooks", href: "/dashboard/webhooks", icon: "↗" },
      { name: "Aplikasi", href: "/dashboard/apps", icon: "▧" },
      { name: "Aplikasi terhubung", href: "/dashboard/connected-apps", icon: "⇄" },
    ],
  },
];

const adminNavigation = [
  {
    label: "RINGKASAN",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: "▦" },
    ],
  },
  {
    label: "WHATSAPP GATEWAY",
    items: [
      { name: "Instances", href: "/dashboard/instances", icon: "▣" },
      { name: "API Keys", href: "/dashboard/api-keys", icon: "⌘" },
      { name: "Webhooks", href: "/dashboard/webhooks", icon: "↗" },
      { name: "Aplikasi", href: "/dashboard/apps", icon: "▧" },
      { name: "Aplikasi terhubung", href: "/dashboard/connected-apps", icon: "⇄" },
    ],
  },
  {
    label: "ADMINISTRASI PLATFORM",
    items: [
      { name: "Accounts", href: "/dashboard/accounts", icon: "▤" },
    ],
  },
];

export function Sidebar({ isSuperAdmin }: SidebarProps) {
  const navigation = isSuperAdmin
    ? adminNavigation
    : customerNavigation;

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-800">
      <div className="flex h-20 items-center border-b border-slate-100 px-6">
        <Brand />
      </div>

      <nav className="flex-1 space-y-8 px-4 py-7">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 text-[11px] font-bold tracking-[0.15em] text-slate-400">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-green-50 hover:text-[#168b45]"
                >
                  <span className="w-5 text-center text-base">
                    {item.icon}
                  </span>
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-5">
        <p className="text-xs font-semibold text-slate-600">WhasLap</p>
        <p className="mt-1 text-xs text-slate-400">
          Management Platform v1.0
        </p>
      </div>
    </aside>
  );
}

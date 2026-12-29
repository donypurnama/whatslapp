import { signOut } from "@/auth";

type HeaderProps = {
  name: string;
  email: string;
};

export function Header({ name, email }: HeaderProps) {
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <header className="flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
      <div>
        <p className="text-sm font-bold text-slate-800">
          WhasLap Management
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Platform Pengelolaan WhatsApp Gateway
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-slate-800">{name}</p>
          <p className="text-xs text-slate-500">{email}</p>
        </div>

        <form action={logout}>
          <button
            type="submit"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            Keluar
          </button>
        </form>
      </div>
    </header>
  );
}

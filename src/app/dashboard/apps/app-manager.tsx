"use client";

import { useActionState } from "react";
import { createClientApp, deleteClientApp, rotateClientSecret, updateRedirectUris } from "./actions";

type AccountOption = { id: string; name: string };
type AppItem = { id: string; name: string; clientId: string; redirectUris: unknown; accountName: string };
type AppActionState = { message: string; secret?: string };

export function AppManager({ accounts, apps }: { accounts: AccountOption[]; apps: AppItem[] }) {
  const [created, createAction, creating] = useActionState<AppActionState, FormData>(createClientApp, { message: "" });
  const [rotated, rotateAction, rotating] = useActionState<AppActionState, FormData>(rotateClientSecret, { message: "" });
  return <div className="space-y-6">
    <section className="rounded-2xl border bg-white p-6">
      <h2 className="text-lg font-bold">Daftarkan aplikasi</h2>
      <form action={createAction} className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-sm">Nama aplikasi<input name="name" required maxLength={100} className="mt-1 w-full rounded-lg border p-3" /></label>
        <label className="text-sm">Account pemilik<select name="accountId" required className="mt-1 w-full rounded-lg border p-3">{accounts.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label className="text-sm md:col-span-2">Redirect URI, satu per baris<textarea name="redirectUris" required rows={3} placeholder="https://app.example/callback" className="mt-1 w-full rounded-lg border p-3" /></label>
        <button disabled={creating} className="rounded-lg bg-green-600 px-4 py-3 font-semibold text-white">{creating ? "Membuat…" : "Buat aplikasi"}</button>
      </form>
      {created.message && <p className="mt-3 text-sm text-slate-700">{created.message}</p>}
      {created.secret && <p className="mt-2 break-all rounded-lg bg-amber-50 p-3 font-mono text-sm">client_secret: {created.secret}</p>}
      {rotated.message && <p className="mt-3 text-sm text-slate-700">{rotated.message}</p>}
      {rotated.secret && <p className="mt-2 break-all rounded-lg bg-amber-50 p-3 font-mono text-sm">client_secret: {rotated.secret}</p>}
    </section>
    <section className="space-y-4">
      {apps.map((app) => <article key={app.id} className="rounded-2xl border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">{app.name}</h3><p className="text-xs text-slate-500">{app.accountName}</p></div><form action={rotateAction}><input type="hidden" name="appId" value={app.id} /><button disabled={rotating} className="rounded-lg border px-3 py-2 text-sm">{rotating ? "Merotasi…" : "Rotasi secret"}</button></form></div>
        <p className="mt-4 text-xs text-slate-500">client_id</p><p className="break-all font-mono text-sm">{app.clientId}</p>
        <form action={updateRedirectUris} className="mt-3">
          <input type="hidden" name="appId" value={app.id} />
          <label className="text-sm">Redirect URI<textarea name="redirectUris" defaultValue={Array.isArray(app.redirectUris) ? app.redirectUris.join("\n") : ""} rows={2} className="mt-1 w-full rounded-lg border p-3" /></label>
          <div className="mt-2 flex gap-2"><button className="rounded-lg border px-3 py-2 text-sm">Simpan redirect URI</button><button formAction={deleteClientApp} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Hapus aplikasi</button></div>
        </form>
      </article>)}
      {!apps.length && <p className="rounded-xl border bg-white p-6 text-slate-600">Belum ada aplikasi terdaftar.</p>}
    </section>
  </div>;
}

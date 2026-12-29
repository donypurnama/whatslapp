import { redirect } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getGatewayInstanceQr, getGatewayInstanceStatus } from "@/lib/gateway-client";
import { authorizeConnect, cancelConnect, createConnectInstance } from "./actions";
import { ConnectStatusRefresh } from "./status-refresh";
import { isRegisteredRedirectUri, isValidConnectRequest } from "@/lib/connect-protocol";

export const instant = false;

export default async function ConnectPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const clientId = params.client_id ?? "";
  const redirectUri = params.redirect_uri ?? "";
  const state = params.state ?? "";
  const challenge = params.code_challenge ?? "";
  if (!isValidConnectRequest({ clientId, redirectUri, state, challenge, method: params.code_challenge_method })) return <main className="mx-auto mt-20 max-w-xl rounded-2xl border bg-white p-8"><h1 className="text-xl font-bold">Permintaan Connect tidak valid</h1><p className="mt-2 text-slate-600">Periksa client_id, redirect_uri, state, dan PKCE S256.</p></main>;
  const app = await prisma.clientApp.findUnique({ where: { clientId }, select: { id: true, name: true, redirectUris: true } });
  if (!app || !isRegisteredRedirectUri(redirectUri, app.redirectUris)) return <main className="mx-auto mt-20 max-w-xl rounded-2xl border bg-white p-8"><h1 className="text-xl font-bold">Aplikasi atau alamat kembali tidak terdaftar</h1></main>;
  const session = await auth();
  if (!session?.user?.id) {
    const callbackUrl = `/connect?${new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString()}`;
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  const accounts = session.user.role === "SUPER_ADMIN"
    ? await prisma.account.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true } })
    : (await prisma.accountMember.findMany({ where: { userId: session.user.id, account: { status: "ACTIVE" } }, include: { account: { select: { id: true, name: true } } } })).map((item) => item.account);
  const instances = await prisma.gatewayInstance.findMany({ where: { accountId: { in: accounts.map((item) => item.id) }, isActive: true }, include: { account: { select: { name: true } } }, orderBy: { createdAt: "desc" } });
  const chosen = instances.find((item) => item.id === params.instance_id);
  let qr: string | null = null;
  let qrExpiresInSeconds: number | null = null;
  let status = chosen?.status;
  if (chosen) {
    try {
      const live = await getGatewayInstanceStatus(chosen.gatewayId);
      status = live.connected ? "CONNECTED" : live.qrAvailable ? "QR_PENDING" : live.connecting ? "CONNECTING" : "DISCONNECTED";
      await prisma.gatewayInstance.update({ where: { id: chosen.id }, data: { status, phoneNumber: live.phoneNumber, ...(live.connected ? { connectedAt: chosen.connectedAt ?? new Date(), lastSeenAt: new Date() } : {}) } });
      if (status === "QR_PENDING") {
        const result = await getGatewayInstanceQr(chosen.gatewayId);
        qr = result.qr;
        qrExpiresInSeconds = result.expiresInSeconds;
      }
    } catch { /* Current database status remains usable when the gateway is unavailable. */ }
  }
  const formParams = JSON.stringify({ redirect_uri: redirectUri, state, code_challenge: challenge });
  return <main className="min-h-screen bg-slate-50 px-4 py-10"><section className="mx-auto max-w-2xl rounded-3xl border bg-white p-6 shadow-sm sm:p-9">
    <ConnectStatusRefresh active={Boolean(chosen && status !== "CONNECTED")} />
    <p className="text-sm font-semibold text-green-700">WhasLap Connect</p><h1 className="mt-2 text-2xl font-extrabold">Hubungkan WhatsApp ke {app.name}</h1>
    <p className="mt-3 text-slate-600">Pilih instance milik Anda atau buat instance baru. Aplikasi ini dapat mengirim pesan, membaca status instance, dan mengelola webhook instance yang Anda izinkan.</p>
    <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Menghubungkan nomor melalui gateway pihak ketiga memiliki risiko nomor WhatsApp dibatasi atau diblokir. Gunakan sesuai kebijakan WhatsApp dan kirim pesan hanya kepada penerima yang menyetujuinya.</p>
    <div className="mt-7 space-y-3">{instances.map((item) => <a key={item.id} href={`/connect?${new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, state, code_challenge: challenge, code_challenge_method: "S256", instance_id: item.id })}`} className={`block rounded-xl border p-4 ${chosen?.id === item.id ? "border-green-500 bg-green-50" : "hover:border-slate-400"}`}><span className="font-semibold">{item.name}</span><span className="ml-2 text-sm text-slate-500">{item.phoneNumber ?? "Nomor belum diketahui"} · {item.account.name} · {chosen?.id === item.id ? status : item.status}</span></a>)}</div>
    <details className="mt-5 rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Buat instance baru</summary><form action={createConnectInstance} className="mt-4 grid gap-3 sm:grid-cols-2"><input type="hidden" name="appId" value={app.id} /><input type="hidden" name="params" value={formParams} /><label className="text-sm">Account<select name="accountId" required className="mt-1 w-full rounded-lg border p-3">{accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="text-sm">Nama instance<input name="name" defaultValue="WhatsApp" required className="mt-1 w-full rounded-lg border p-3" /></label><button className="rounded-lg bg-green-600 px-4 py-3 font-semibold text-white sm:col-span-2">Buat instance</button></form></details>
    {chosen && <section className="mt-6 rounded-xl border bg-slate-50 p-5"><h2 className="font-bold">Status koneksi: {status}</h2>{qr && <div className="mt-4 flex flex-col items-center gap-3"><QRCodeSVG value={qr} size={240} /><p className="text-sm text-slate-600">Pindai QR dengan WhatsApp di ponsel Anda.</p><p className="text-xs text-slate-500">QR berlaku {qrExpiresInSeconds} detik. Status diperbarui otomatis.</p></div>}<form method="get" className="mt-4"><input type="hidden" name="client_id" value={clientId} /><input type="hidden" name="redirect_uri" value={redirectUri} /><input type="hidden" name="state" value={state} /><input type="hidden" name="code_challenge" value={challenge} /><input type="hidden" name="code_challenge_method" value="S256" /><input type="hidden" name="instance_id" value={chosen.id} /><button className="rounded-lg border bg-white px-4 py-2">Perbarui Status</button></form></section>}
    {chosen && status === "CONNECTED" && <div className="mt-6 grid gap-3 sm:grid-cols-2"><form action={authorizeConnect}><input type="hidden" name="clientId" value={clientId} /><input type="hidden" name="redirectUri" value={redirectUri} /><input type="hidden" name="state" value={state} /><input type="hidden" name="challenge" value={challenge} /><input type="hidden" name="instanceId" value={chosen.id} /><button className="w-full rounded-lg bg-green-600 px-4 py-3 font-bold text-white">Izinkan</button></form><form action={cancelConnect}><input type="hidden" name="clientId" value={clientId} /><input type="hidden" name="redirectUri" value={redirectUri} /><input type="hidden" name="state" value={state} /><button className="w-full rounded-lg border px-4 py-3 font-bold">Batal</button></form></div>}
  </section></main>;
}

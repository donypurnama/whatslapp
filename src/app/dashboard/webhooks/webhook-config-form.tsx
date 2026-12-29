"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveWebhookConfig,
  disableWebhookConfig,
} from "./actions";

type Props = {
  instance: {
    id: string;
    name: string;
    gatewayId: string;
    phoneNumber: string | null;
    status: string;
    webhookConfig: {
      url: string;
      isEnabled: boolean;
      updatedAt: string;
    } | null;
  };
  canManage: boolean;
};

const initialState = {
  success: false,
  message: "",
  secret: undefined as string | undefined,
};

export function WebhookConfigForm({ instance, canManage }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    saveWebhookConfig,
    initialState,
  );
  const [disableMessage, setDisableMessage] = useState("");
  const [disablePending, startDisable] = useTransition();
  const [copied, setCopied] = useState(false);

  const enabled = instance.webhookConfig?.isEnabled === true;

  async function copySecret() {
    if (!state.secret) return;

    try {
      await navigator.clipboard.writeText(state.secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function handleDisable() {
    if (!window.confirm(`Nonaktifkan Webhook untuk ${instance.name}?`)) {
      return;
    }

    const formData = new FormData();
    formData.set("instanceId", instance.id);
    setDisableMessage("");

    startDisable(async () => {
      const result = await disableWebhookConfig(formData);
      setDisableMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {instance.name}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {instance.phoneNumber || "Nomor belum tersedia"}
          </p>
          <p className="mt-1 break-all font-mono text-xs text-slate-400">
            {instance.gatewayId}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
            enabled
              ? "bg-green-100 text-green-800"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {enabled ? "Webhook Aktif" : "Webhook Nonaktif"}
        </span>
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 p-3">
        <p className="text-xs text-slate-500">Status WhatsApp Instance</p>
        <p className="mt-1 text-sm font-semibold text-slate-800">
          {instance.status}
        </p>
      </div>

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="instanceId" value={instance.id} />

        <div>
          <label
            htmlFor={`webhook-url-${instance.id}`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Webhook Endpoint URL
          </label>
          <input
            id={`webhook-url-${instance.id}`}
            name="url"
            type="url"
            required
            maxLength={1000}
            defaultValue={instance.webhookConfig?.url ?? ""}
            disabled={!canManage || pending}
            placeholder="https://domainanda.com/api/webhooks/whatsapp"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 disabled:bg-slate-100"
          />
          <p className="mt-1 text-xs text-slate-400">
            Gunakan HTTPS port 443 dan alamat IP publik.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-800">
            Event Webhook
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked disabled />
            message.received — Pesan WhatsApp masuk
          </label>
          <p className="mt-2 text-xs text-slate-400">
            Event lain belum tersedia.
          </p>
        </div>

        {canManage && (
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="rotateSecret"
              className="mt-0.5"
            />
            <span>
              Rotasi Webhook Secret
              <span className="mt-1 block text-xs text-slate-500">
                Membuat secret baru. Perbarui secret pada aplikasi
                penerima Webhook setelah rotasi.
              </span>
            </span>
          </label>
        )}

        {state.message && (
          <div
            className={`rounded-lg px-4 py-3 text-sm ${
              state.success
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {state.message}
          </div>
        )}

        {state.secret && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">
              Simpan Webhook Secret Sekarang
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Secret hanya ditampilkan saat dibuat atau dirotasi.
              Simpan dengan aman karena tidak dapat ditampilkan kembali.
            </p>
            <input
              type="text"
              readOnly
              value={state.secret}
              className="mt-3 w-full rounded-lg border border-amber-200 bg-white px-3 py-2.5 font-mono text-xs text-slate-800"
            />
            <button
              type="button"
              onClick={copySecret}
              className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
            >
              {copied ? "Berhasil Disalin" : "Salin Secret"}
            </button>
          </div>
        )}

        {canManage && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pending || disablePending}
              className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
            >
              {pending
                ? "Menyimpan..."
                : enabled
                  ? "Simpan Perubahan"
                  : "Simpan dan Aktifkan"}
            </button>

            {enabled && (
              <button
                type="button"
                onClick={handleDisable}
                disabled={pending || disablePending}
                className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                {disablePending ? "Menonaktifkan..." : "Nonaktifkan Webhook"}
              </button>
            )}
          </div>
        )}

        {disableMessage && (
          <p className="text-sm text-slate-600">{disableMessage}</p>
        )}
      </form>

      {instance.webhookConfig && (
        <p className="mt-4 text-xs text-slate-400">
          Terakhir diperbarui:{" "}
          {new Date(instance.webhookConfig.updatedAt).toLocaleString(
            "id-ID",
            { timeZone: "Asia/Jakarta" },
          )}
        </p>
      )}
    </section>
  );
}

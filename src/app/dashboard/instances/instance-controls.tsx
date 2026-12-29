"use client";

import { useState, useTransition } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  getInstanceQr,
  refreshInstanceStatus,
} from "./actions";

type Props = {
  instanceId: string;
  canManage: boolean;
  initialStatus: string;
};

const statusLabels: Record<string, string> = {
  CREATING: "Membuat instance",
  CONNECTED: "Terhubung",
  DISCONNECTED: "Terputus",
  QR_PENDING: "Menunggu scan QR",
  CONNECTING: "Menghubungkan",
  LOGGED_OUT: "Logout",
  ERROR: "Error",
};

const statusStyles: Record<string, string> = {
  CONNECTED: "bg-green-50 text-green-700",
  QR_PENDING: "bg-amber-50 text-amber-700",
  CONNECTING: "bg-blue-50 text-blue-700",
  CREATING: "bg-blue-50 text-blue-700",
  DISCONNECTED: "bg-slate-100 text-slate-600",
  LOGGED_OUT: "bg-red-50 text-red-700",
  ERROR: "bg-red-50 text-red-700",
};

export function InstanceControls({
  instanceId,
  canManage,
  initialStatus,
}: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [qr, setQr] = useState<string | null>(null);
  const [qrExpired, setQrExpired] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function loadQr() {
    setMessage("");
    setQr(null);
    setQrExpired(false);

    startTransition(async () => {
      const result = await getInstanceQr(instanceId);

      if (result.success && result.qr) {
        setQr(result.qr);

        window.setTimeout(() => {
          setQrExpired(true);
        }, Math.max(1, result.expiresInSeconds) * 1000);
      } else {
        setMessage(result.message || "QR Code belum tersedia.");
      }
    });
  }

  function refreshStatus() {
    setMessage("");

    startTransition(async () => {
      const result = await refreshInstanceStatus(instanceId);

      if (result.success && result.status) {
        setStatus(result.status);

        if (result.connected) {
          setQr(null);
          setQrExpired(false);
        }

        setMessage(result.message || "");
      } else {
        setMessage(result.message || "Gagal memperbarui status.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">
              Status Koneksi
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Status koneksi terbaru dari Gateway Engine.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              statusStyles[status] ?? "bg-slate-100 text-slate-600"
            }`}
          >
            {statusLabels[status] ?? status}
          </span>
        </div>

        <button
          type="button"
          onClick={refreshStatus}
          disabled={isPending}
          className="mt-5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {isPending ? "Memproses..." : "Perbarui Status"}
        </button>
      </section>

      {canManage && status !== "CONNECTED" && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">
            Hubungkan WhatsApp
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Ambil QR Code, kemudian scan menggunakan WhatsApp pada
            ponsel yang ingin dihubungkan.
          </p>

          <button
            type="button"
            onClick={loadQr}
            disabled={isPending}
            className="mt-4 rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
          >
            {isPending
              ? "Memproses..."
              : qr
                ? "Muat Ulang QR Code"
                : "Tampilkan QR Code"}
          </button>

          {qr && (
            <div className="mt-5 flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5">
              {qrExpired ? (
                <div className="py-8 text-center">
                  <p className="font-semibold text-amber-700">
                    QR Code mungkin sudah kedaluwarsa.
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Muat ulang QR Code untuk mendapatkan kode terbaru.
                  </p>
                </div>
              ) : (
                <>
                  <QRCodeSVG
                    value={qr}
                    size={240}
                    level="M"
                    includeMargin
                  />
                  <p className="mt-4 text-center text-sm text-slate-500">
                    Buka WhatsApp → Perangkat tertaut → Tautkan perangkat.
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {!canManage && (
        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
          Anda memiliki akses hanya-baca. Hubungi Account Admin untuk
          menghubungkan nomor WhatsApp.
        </p>
      )}

      {message && (
        <div
          role="status"
          className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700"
        >
          {message}
        </div>
      )}
    </div>
  );
}

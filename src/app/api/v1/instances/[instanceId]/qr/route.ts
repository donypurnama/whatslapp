import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicApi } from "@/lib/public-api-auth";
import { getGatewayInstanceQr } from "@/lib/gateway-client";

export async function GET(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "instances:read", instanceId);
  if (auth.error) return auth.error;
  const instance = await prisma.gatewayInstance.findFirst({ where: { id: instanceId, accountId: auth.key.accountId, isActive: true } });
  if (!instance) return NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404, headers: auth.key.rateHeaders });
  if (instance.status !== "QR_PENDING") return NextResponse.json({ success: false, error: "QR belum tersedia.", code: "not_qr_required" }, { status: 409, headers: auth.key.rateHeaders });
  try {
    const qr = await getGatewayInstanceQr(instance.gatewayId);
    return NextResponse.json({ qr: qr.qr, expiresAt: new Date(Date.now() + qr.expiresInSeconds * 1000).toISOString() }, { headers: auth.key.rateHeaders });
  } catch {
    return NextResponse.json({ success: false, error: "Gateway WhatsApp sedang tidak tersedia." }, { status: 503, headers: auth.key.rateHeaders });
  }
}

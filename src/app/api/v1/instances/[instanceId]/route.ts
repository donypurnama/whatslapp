import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicApi } from "@/lib/public-api-auth";
import { getGatewayInstanceStatus } from "@/lib/gateway-client";
import { emitInstanceWebhook } from "@/lib/webhook-delivery";

export async function GET(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "instances:read", instanceId);
  if (auth.error) return auth.error;
  const instance = await prisma.gatewayInstance.findFirst({ where: { id: instanceId, accountId: auth.key.accountId, isActive: true } });
  if (!instance) return NextResponse.json({ success: false, error: "Instance tidak ditemukan." }, { status: 404, headers: auth.key.rateHeaders });
  let gateway;
  try {
    gateway = await getGatewayInstanceStatus(instance.gatewayId);
  } catch {
    return NextResponse.json({ success: false, error: "Gateway WhatsApp sedang tidak tersedia." }, { status: 503, headers: auth.key.rateHeaders });
  }
  const nextStatus = gateway.connected ? "CONNECTED" : gateway.qrAvailable ? "QR_PENDING" : gateway.connecting ? "CONNECTING" : "DISCONNECTED";
  const transitioned = instance.status !== nextStatus;
  const now = new Date();
  const updated = await prisma.gatewayInstance.update({
    where: { id: instance.id },
    data: {
      status: nextStatus,
      phoneNumber: gateway.phoneNumber,
      ...(gateway.connected && instance.status !== "CONNECTED" ? { connectedAt: now } : {}),
      ...(gateway.connected ? { lastSeenAt: now } : {}),
    },
  });
  const status = nextStatus === "CONNECTED" ? "connected" : nextStatus === "QR_PENDING" ? "qr_required" : nextStatus === "CONNECTING" ? "connecting" : "disconnected";
  if (transitioned) {
    after(() => emitInstanceWebhook(instance.id, "connection.update", {
      status,
      timestamp: now.toISOString(),
    }));
  }
  return NextResponse.json({ instanceId: updated.id, gatewayId: updated.gatewayId, status, phone: updated.phoneNumber, connectedAt: updated.connectedAt, lastSeenAt: updated.lastSeenAt }, { headers: auth.key.rateHeaders });
}

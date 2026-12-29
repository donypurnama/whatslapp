import { NextRequest, NextResponse } from "next/server";
import { authenticatePublicApi } from "@/lib/public-api-auth";
import { sendConfiguredWebhookTest } from "@/lib/webhook-delivery";

export async function POST(request: NextRequest, context: { params: Promise<{ instanceId: string }> }) {
  const { instanceId } = await context.params;
  const auth = await authenticatePublicApi(request, "webhooks:manage", instanceId);
  if (auth.error) return auth.error;
  try {
    const receiverStatus = await sendConfiguredWebhookTest(instanceId, auth.key.accountId);
    if (receiverStatus === null) return NextResponse.json({ success: false, error: "Webhook belum dikonfigurasi." }, { status: 409, headers: auth.key.rateHeaders });
    return NextResponse.json({ receiverStatus }, { status: 200, headers: auth.key.rateHeaders });
  } catch {
    return NextResponse.json({ success: false, error: "Webhook receiver tidak dapat dihubungi." }, { status: 502, headers: auth.key.rateHeaders });
  }
}

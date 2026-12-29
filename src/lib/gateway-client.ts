type GatewayStatusResponse = {
  id: string;
  connected: boolean;
  connecting: boolean;
  phoneNumber: string | null;
  lastError: string | null;
  qrAvailable: boolean;
};

type GatewayCreateResponse = GatewayStatusResponse & {
  message: string;
};

type GatewayQrResponse = {
  id: string;
  qr: string;
  expiresInSeconds: number;
};

export class GatewayApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "GatewayApiError";
  }
}

async function gatewayRequest<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 10000,
): Promise<T> {
  const baseUrl = process.env.GATEWAY_INTERNAL_URL;
  const apiKey = process.env.GATEWAY_INTERNAL_API_KEY;

  if (!baseUrl || !apiKey) {
    throw new GatewayApiError(
      "Konfigurasi Gateway belum tersedia.",
      500,
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${baseUrl.replace(/\/+$/, "")}${path}`,
      {
        ...options,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
  } catch {
    throw new GatewayApiError(
      "Gateway tidak dapat dihubungi.",
      503,
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.error === "string"
        ? data.error
        : "Permintaan ke Gateway gagal.";

    throw new GatewayApiError(message, response.status);
  }

  return data as T;
}

export async function createGatewayInstance() {
  return gatewayRequest<GatewayCreateResponse>(
    "/instances",
    { method: "POST" },
  );
}

export async function getGatewayInstanceStatus(gatewayId: string) {
  return gatewayRequest<GatewayStatusResponse>(
    `/instances/${encodeURIComponent(gatewayId)}`,
  );
}

export async function getGatewayInstanceQr(gatewayId: string) {
  return gatewayRequest<GatewayQrResponse>(
    `/instances/${encodeURIComponent(gatewayId)}/qr`,
  );
}

type GatewaySendResponse = {
  accepted: boolean;
  instanceId: string;
  messageId: string | null;
};

export async function sendGatewayMessage(
  gatewayId: string,
  to: string,
  message: string,
  imageUrl?: string,
) {
  return gatewayRequest<GatewaySendResponse>(
    `/instances/${encodeURIComponent(gatewayId)}/send`,
    {
      method: "POST",
      body: JSON.stringify({ to, message, ...(imageUrl ? { imageUrl } : {}) }),
    },
    imageUrl ? 60000 : 10000,
  );
}

type GatewayWebhookConfigResponse = {
  instanceId: string;
  enabled: boolean;
  url: string | null;
  secretConfigured: boolean;
};

type GatewayWebhookUpdateResponse = {
  message: string;
  instanceId: string;
  enabled: boolean;
  url: string;
  secretConfigured: boolean;
};

type GatewayWebhookDisableResponse = {
  message: string;
  instanceId: string;
  enabled: boolean;
};

export async function getGatewayWebhookConfig(gatewayId: string) {
  return gatewayRequest<GatewayWebhookConfigResponse>(
    `/instances/${encodeURIComponent(gatewayId)}/webhook`,
  );
}

export async function updateGatewayWebhookConfig(
  gatewayId: string,
  url: string,
  secret: string,
) {
  return gatewayRequest<GatewayWebhookUpdateResponse>(
    `/instances/${encodeURIComponent(gatewayId)}/webhook`,
    {
      method: "PUT",
      body: JSON.stringify({ url, secret }),
    },
  );
}

export async function disableGatewayWebhook(gatewayId: string) {
  return gatewayRequest<GatewayWebhookDisableResponse>(
    `/instances/${encodeURIComponent(gatewayId)}/webhook`,
    {
      method: "DELETE",
    },
  );
}

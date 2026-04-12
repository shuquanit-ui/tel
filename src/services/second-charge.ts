type FetchJsonOptions = {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
};

const DEFAULT_SECOND_CHARGE_CONFIG = {
  enabled: false,
  agentAmount: 10,
  salespersonAmount: 5,
  validDays: 7,
};

async function readJsonResponse(response: Response) {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function safeGet<T>(url: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(url, { credentials: 'include' });
    const json = await readJsonResponse(response);
    if (!response.ok || json?.success === false) {
      return fallback;
    }
    return ((json?.data ?? json?.items ?? json) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

async function safeMutate<T>(url: string, options: FetchJsonOptions): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    method: options.method || 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body:
      typeof options.body === 'string' || options.body instanceof FormData
        ? options.body
    : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
  });
  const text = await response.text();
  const json = text ? (() => {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  })() : undefined;
  if (!response.ok || (text && !json) || json?.success === false) {
    throw new Error(json?.message || json?.errorMessage || response.statusText || '请求失败');
  }
  return ((json?.data ?? json?.items ?? json) as T) ?? ({} as T);
}

export type SecondChargeConfig = {
  enabled: boolean;
  agentAmount: number;
  salespersonAmount: number;
  validDays: number;
};

export type SecondChargeStatus = 'pending' | 'returned' | 'approved';

export type SecondChargeRecord = API.SecondChargeRequest;

export type SecondChargeMonthlySummary = API.SecondChargeMonthlySummary;

export const getDefaultSecondChargeConfig = (): SecondChargeConfig => ({ ...DEFAULT_SECOND_CHARGE_CONFIG });

export async function fetchSecondChargeConfig(): Promise<SecondChargeConfig> {
  const data = await safeGet<Partial<SecondChargeConfig> | undefined>('/api/second-charge/config', undefined as any);
  if (!data) return getDefaultSecondChargeConfig();
  return {
    enabled: Boolean(data.enabled),
    agentAmount: Number(data.agentAmount ?? DEFAULT_SECOND_CHARGE_CONFIG.agentAmount),
    salespersonAmount: Number(data.salespersonAmount ?? DEFAULT_SECOND_CHARGE_CONFIG.salespersonAmount),
    validDays: Number((data as any).validDays ?? DEFAULT_SECOND_CHARGE_CONFIG.validDays),
  };
}

export async function saveSecondChargeConfig(payload: SecondChargeConfig) {
  return safeMutate<SecondChargeConfig>('/api/second-charge/config', {
    method: 'PATCH',
    body: payload,
  });
}

export async function listSecondChargeRequests(params: {
  month: string;
  status?: SecondChargeStatus | 'all';
}): Promise<SecondChargeRecord[]> {
  const searchParams = new URLSearchParams({ month: params.month });
  if (params.status && params.status !== 'all') {
    searchParams.set('status', params.status);
  }
  const data = await safeGet<SecondChargeRecord[]>(`/api/second-charge/list?${searchParams.toString()}`, []);
  return Array.isArray(data) ? data : [];
}

export async function fetchSecondChargeMonthlySummary(month: string): Promise<SecondChargeMonthlySummary> {
  const fallback: SecondChargeMonthlySummary = {
    month,
    recordCount: 0,
    pendingCount: 0,
    returnedCount: 0,
    approvedCount: 0,
    agentAmount: 0,
    salespersonAmount: 0,
    totalAmount: 0,
  };
  const data = await safeGet<Partial<SecondChargeMonthlySummary> | undefined>(
    `/api/second-charge/monthly-summary?month=${month}`,
    undefined as any,
  );
  if (!data) return fallback;
  return {
    ...fallback,
    ...data,
    month,
    recordCount: Number(data.recordCount ?? 0),
    pendingCount: Number(data.pendingCount ?? 0),
    returnedCount: Number(data.returnedCount ?? 0),
    approvedCount: Number(data.approvedCount ?? 0),
    agentAmount: Number(data.agentAmount ?? 0),
    salespersonAmount: Number(data.salespersonAmount ?? 0),
    totalAmount: Number(data.totalAmount ?? 0),
    archived: Boolean(data.archived),
  };
}

export async function createSecondChargeRequest(payload: {
  cardId: number;
  submitAsUserId?: number;
  salespersonName?: string;
  submitNote?: string;
}) {
  return safeMutate<SecondChargeRecord>('/api/second-charge', {
    method: 'POST',
    body: payload,
  });
}

export async function updateSecondChargeRequest(
  id: number,
  payload: {
    action: 'approve' | 'return' | 'resubmit';
    salespersonName?: string;
    submitNote?: string;
    reviewNote?: string;
  },
) {
  return safeMutate<SecondChargeRecord | { record?: SecondChargeRecord; reopenedMonths?: string[]; approvedMonth?: string }>(
    `/api/second-charge/${id}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

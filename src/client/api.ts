import type {
  CreateLoopInput,
  Loop,
  LoopFilterParams,
  LoopResponse,
  LoopsListResponse,
  ToggleLoopResponse,
  UpdateLoopInput,
} from '../shared/types.js';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new ApiError(
      data.error ?? `Request failed with status ${response.status}`,
      response.status,
    );
  }
  return data;
}

export async function fetchLoops(
  params: LoopFilterParams = {},
): Promise<LoopsListResponse> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.category && params.category !== 'all') {
    searchParams.set('category', params.category);
  }
  if (params.status) searchParams.set('status', params.status);
  if (params.priority && params.priority !== 'all') {
    searchParams.set('priority', params.priority);
  }
  if (params.sort) searchParams.set('sort', params.sort);
  if (params.date) searchParams.set('date', params.date);

  const query = searchParams.toString();
  return requestJson<LoopsListResponse>(`/api/loops${query ? `?${query}` : ''}`);
}

export async function createLoop(input: CreateLoopInput): Promise<Loop> {
  const data = await requestJson<LoopResponse>('/api/loops', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.loop;
}

export async function updateLoop(
  id: string,
  patch: UpdateLoopInput,
): Promise<Loop> {
  const data = await requestJson<LoopResponse>(
    `/api/loops/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
  );
  return data.loop;
}

export async function toggleLoopCheckIn(
  id: string,
  date: string,
): Promise<ToggleLoopResponse> {
  return requestJson<ToggleLoopResponse>(
    `/api/loops/${encodeURIComponent(id)}/toggle`,
    {
      method: 'POST',
      body: JSON.stringify({ date }),
    },
  );
}

export async function deleteLoop(id: string): Promise<void> {
  await requestJson<{ deleted: boolean; id: string }>(
    `/api/loops/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}

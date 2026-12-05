// API 客户端：VITE_API_BASE 未设置时走内置 mock 适配器；设置后切换为真实 fetch，
// 端点契约不变（README「对接点」节列明真实后端联调时仅需配置该环境变量）。
import type { BatchResultEntry, QueueFilters, ReviewItem } from './types';
import { MockStore } from './mockStore';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const BASE = import.meta.env.VITE_API_BASE as string | undefined;

function delay<T>(value: T, ms = 60): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

const store = new MockStore();

async function realRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!resp.ok) {
    const body = (await resp.json().catch(() => ({}))) as { message?: string };
    throw new ApiError(resp.status, body.message ?? `HTTP ${resp.status}`);
  }
  return (await resp.json()) as T;
}

async function mockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const [pathname, query] = path.split('?');
  const qs = new URLSearchParams(query ?? '');

  if (init?.method === 'POST' && /^\/api\/v1\/admin\/taxonomy\/review-queue\/[^/]+\/approve$/.test(pathname)) {
    const id = pathname.split('/')[5];
    store.approve(id);
    return delay({ ok: true } as T);
  }

  if (init?.method === 'POST' && /^\/api\/v1\/admin\/taxonomy\/review-queue\/[^/]+\/reject$/.test(pathname)) {
    const id = pathname.split('/')[5];
    const body = JSON.parse(String(init.body ?? '{}')) as { reason?: string };
    if (!body.reason || !body.reason.trim()) {
      throw new ApiError(422, '驳回原因必填');
    }
    store.reject(id, body.reason);
    return delay({ ok: true } as T);
  }

  if (init?.method === 'POST' && pathname === '/api/v1/admin/taxonomy/review-queue/batch-approve') {
    const body = JSON.parse(String(init.body ?? '{}')) as { ids?: string[] };
    return delay(store.batchApprove(body.ids ?? []) as T);
  }

  if (pathname === '/api/v1/admin/taxonomy/review-queue' && !init?.method) {
    const filters: QueueFilters = {
      dictCode: qs.get('dict_code') || undefined,
      type: (qs.get('type') || undefined) as QueueFilters['type'],
      source: (qs.get('source') || undefined) as QueueFilters['source'],
    };
    const items = store.list(filters);
    return delay({ items, total: items.length } as T);
  }

  throw new ApiError(404, `mock 未实现的端点: ${pathname}`);
}

export function request<T>(path: string, init?: RequestInit): Promise<T> {
  return BASE ? realRequest<T>(path, init) : mockRequest<T>(path, init);
}

// —— 页面使用的四个操作（契约即 README 对接点） ——

export interface QueueResponse {
  items: ReviewItem[];
  total: number;
}

export function fetchQueue(filters: QueueFilters): Promise<QueueResponse> {
  const qs = new URLSearchParams();
  if (filters.dictCode) qs.set('dict_code', filters.dictCode);
  if (filters.type) qs.set('type', filters.type);
  if (filters.source) qs.set('source', filters.source);
  const q = qs.toString();
  return request<QueueResponse>(`/api/v1/admin/taxonomy/review-queue${q ? `?${q}` : ''}`);
}

export function approveItem(id: string): Promise<{ ok: boolean }> {
  return request(`/api/v1/admin/taxonomy/review-queue/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function rejectItem(id: string, reason: string): Promise<{ ok: boolean }> {
  return request(`/api/v1/admin/taxonomy/review-queue/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function batchApprove(ids: string[]): Promise<{ results: BatchResultEntry[] }> {
  return request('/api/v1/admin/taxonomy/review-queue/batch-approve', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
}

/** 演示/测试专用：批量通过时让指定 id 失败（模拟该条刚被其他管理员处理）。真实后端接入后无需。 */
export function __demoSetBatchFailures(ids: string[]) {
  store.failIdsOnBatch = new Set(ids);
}

/** 测试专用：重置 mock 数据与批量失败注入。 */
export function __testResetStore() {
  store.reset();
}

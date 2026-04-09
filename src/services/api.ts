/**
 * API service layer — typed fetch wrappers for DEF Lambda endpoints.
 * When VITE_API_BASE_URL is set, calls the live API Gateway.
 * When unset, callers fall back to local mock data automatically.
 * @module api
 */
import type { DEFProject, RAIDDItem } from '../data/mockData';

// ─── Base config ──────────────────────────────────────────────────────────────

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

/**
 * True when the app is wired to the live Lambda API.
 * False in local development (falls back to mock data in hooks).
 */
export const IS_LIVE_API: boolean = Boolean(BASE_URL);

// ─── Core fetch helper ────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  if (!response.ok) {
    throw new Error(
      `API ${options?.method ?? 'GET'} ${path} failed with status ${response.status}`
    );
  }
  return response.json() as Promise<T>;
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export const projectsApi = {
  getAll:   ():               Promise<DEFProject[]> => apiFetch<DEFProject[]>('/projects'),
  getById:  (id: string):     Promise<DEFProject>   => apiFetch<DEFProject>(`/projects/${id}`),
  create:   (p: Omit<DEFProject, 'id'>): Promise<DEFProject> =>
    apiFetch<DEFProject>('/projects', { method: 'POST', body: JSON.stringify(p) }),
  update:   (id: string, updates: Partial<DEFProject>): Promise<DEFProject> =>
    apiFetch<DEFProject>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
};

// ─── RAIDD items ──────────────────────────────────────────────────────────────

export const raiddApi = {
  getByProject: (projectId: string): Promise<RAIDDItem[]> =>
    apiFetch<RAIDDItem[]>(`/projects/${projectId}/raidd`),
  getById: (projectId: string, raiddId: string): Promise<RAIDDItem> =>
    apiFetch<RAIDDItem>(`/projects/${projectId}/raidd/${raiddId}`),
  create: (projectId: string, item: Omit<RAIDDItem, 'id'>): Promise<RAIDDItem> =>
    apiFetch<RAIDDItem>(`/projects/${projectId}/raidd`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  update: (projectId: string, raiddId: string, updates: Partial<RAIDDItem>): Promise<RAIDDItem> =>
    apiFetch<RAIDDItem>(`/projects/${projectId}/raidd/${raiddId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
};

// ─── Config ───────────────────────────────────────────────────────────────────

export const configApi = {
  get: (): Promise<Record<string, unknown>> => apiFetch<Record<string, unknown>>('/config'),
  update: (updates: Record<string, unknown>): Promise<Record<string, unknown>> =>
    apiFetch<Record<string, unknown>>('/config', { method: 'PUT', body: JSON.stringify(updates) }),
};

/**
 * React data-fetching hooks wrapping the API service layer.
 * Each hook returns { data, loading, error, refetch }.
 * Falls back to local mock data automatically when IS_LIVE_API is false.
 * @module useApi
 */
import { useState, useEffect, useCallback } from 'react';
import { projectsApi, IS_LIVE_API } from '../services/api';
import { MOCK_PROJECTS, type DEFProject } from '../data/mockData';

// ─── Shared state shape ────────────────────────────────────────────────────────

export interface ApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

export interface ApiResult<T> extends ApiState<T> {
  refetch: () => Promise<void>;
}

// ─── useProjects ──────────────────────────────────────────────────────────────

/**
 * Fetches the list of DEF Projects.
 * When IS_LIVE_API is false, returns the local mock project list immediately.
 */
export function useProjects(): ApiResult<DEFProject[]> {
  const [state, setState] = useState<ApiState<DEFProject[]>>({
    data:    MOCK_PROJECTS,
    loading: IS_LIVE_API,
    error:   null,
  });

  const refetch = useCallback(async () => {
    if (!IS_LIVE_API) {
      setState({ data: MOCK_PROJECTS, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await projectsApi.getAll();
      setState({ data, loading: false, error: null });
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        error: (err as Error).message,
      }));
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { ...state, refetch };
}

// ─── useProject ───────────────────────────────────────────────────────────────

/**
 * Fetches a single DEF Project by ID.
 */
export function useProject(projectId: string): ApiResult<DEFProject | undefined> {
  const mockProject = MOCK_PROJECTS.find((p) => p.id === projectId);

  const [state, setState] = useState<ApiState<DEFProject | undefined>>({
    data:    mockProject,
    loading: IS_LIVE_API,
    error:   null,
  });

  const refetch = useCallback(async () => {
    if (!IS_LIVE_API) {
      setState({ data: mockProject, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await projectsApi.getById(projectId);
      setState({ data, loading: false, error: null });
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        error: (err as Error).message,
      }));
    }
  }, [projectId, mockProject]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { ...state, refetch };
}

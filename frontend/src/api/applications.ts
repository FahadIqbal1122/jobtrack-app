// TanStack Query hooks: they fetch, cache and refresh application data for the pages.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Application, ApplicationInput, Stats, Status } from '../lib/types';

export function useStats() {
  return useQuery({
    queryKey: keys.stats,
    queryFn: () => api<Stats>('/stats'),
  });
}

export interface ApplicationFilters {
  status?: Status;
  q?: string;
  sort?: string;
}

// Stats live under the 'applications' key too, so any create/update/delete refreshes the dashboard.
const keys = {
  all: ['applications'] as const,
  stats: ['applications', 'stats'] as const,
  list: (f: ApplicationFilters) => ['applications', 'list', f] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
};

export function useApplications(filters: ApplicationFilters) {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.q) params.set('q', filters.q);
  if (filters.sort) params.set('sort', filters.sort);
  const qs = params.toString();

  return useQuery({
    queryKey: keys.list(filters),
    queryFn: () => api<Application[]>(`/applications${qs ? `?${qs}` : ''}`),
    placeholderData: (previous) => previous, // keep showing old rows while a new filter loads
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: () => api<Application>(`/applications/${id}`),
  });
}

export function useCreateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ApplicationInput) => api<Application>('/applications', { method: 'POST', body: input }),
    onSuccess: (created) => {
      qc.setQueryData(keys.detail(created.id), created);
      qc.invalidateQueries({ queryKey: keys.all });
    },
  });
}

export function useUpdateApplication(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ApplicationInput) =>
      api<Application>(`/applications/${id}`, { method: 'PATCH', body: input }),
    onSuccess: (updated) => {
      qc.setQueryData(keys.detail(id), updated);
      qc.invalidateQueries({ queryKey: keys.all });
    },
  });
}

export function useDeleteApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/applications/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: keys.detail(id) });
      qc.invalidateQueries({ queryKey: keys.all });
    },
  });
}

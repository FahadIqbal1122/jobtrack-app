// A small fetch wrapper that handles tokens and errors for every API call.
//
// Token strategy:
//  - The access token (15 min) is kept in memory only (a JS variable), never in localStorage,
//    so a malicious script can't read it from storage.
//  - The refresh token (7 days) lives in an HttpOnly cookie the browser sends to /api/v1/auth/*.
//  - When a call gets 401 (access token expired), we call /auth/refresh once and retry.

import type { TokenResponse } from './types';

const BASE = '/api/v1';

let accessToken: string | null = null;
let onSessionExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Called when refreshing fails, so the app can send the user back to the login page. */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

/** An error from the API, with per-field messages when the server sent validation errors. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    // Spring returns RFC 9457 Problem Details: { title, status, detail, errors? }
    const body = await res.json();
    return new ApiError(res.status, body.detail ?? body.title ?? res.statusText, body.errors ?? {});
  } catch {
    return new ApiError(res.status, res.statusText || 'Request failed');
  }
}

let refreshInFlight: Promise<boolean> | null = null;

/** Gets a new access token using the refresh cookie. Concurrent callers share one request. */
export function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'same-origin' });
      if (!res.ok) {
        accessToken = null;
        return false;
      }
      const data: TokenResponse = await res.json();
      accessToken = data.accessToken;
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

// These endpoints must never trigger an automatic refresh-and-retry.
const NO_RETRY = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export async function api<T>(path: string, options: Options = {}, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

  const res = await fetch(`${BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
  });

  if (res.status === 401 && retry && !NO_RETRY.includes(path)) {
    if (await refreshAccessToken()) {
      return api<T>(path, options, false);
    }
    onSessionExpired?.();
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

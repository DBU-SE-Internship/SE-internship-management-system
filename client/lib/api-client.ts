import type { ApiResponse, ApiErrorResponse } from '@/types/api.types';

const RAW_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const API_BASE_URL = RAW_BASE_URL.endsWith('/api')
  ? RAW_BASE_URL
  : `${RAW_BASE_URL}/api`;

/**
 * Standard fetch wrapper that handles JSON envelopes, Better Auth credentials,
 * and error formatting uniformly across all frontend features.
 */
export async function apiClient<
  T,
  TResponse extends ApiResponse<T> = ApiResponse<T>,
>(
  endpoint: string,
  options: RequestInit = {}
): Promise<TResponse> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // Includes Better Auth session cookies automatically
  });

  const data = await response.json();

  if (!response.ok) {
    const errorPayload = data as ApiErrorResponse;
    throw new Error(
      errorPayload.error?.message || `Request failed with status ${response.status}`
    );
  }

  return data as TResponse;
}

/**
 * Binary fetch helper sharing the centralized API base URL and session credentials
 * for authorized document previews and downloads (e.g., official PDF letters).
 */
export async function apiFetchBlob(
  endpoint: string
): Promise<{ blob: Blob; fileName: string | null }> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorPayload = (await response.json()) as ApiErrorResponse;
      if (errorPayload.error?.message) {
        message = errorPayload.error.message;
      }
    } catch {
      // Non-JSON error response; retain HTTP status message.
    }
    throw new Error(message);
  }

  const header = response.headers.get('content-disposition') ?? '';
  const fileMatch = /filename="([^"]+)"/i.exec(header);
  return {
    blob: await response.blob(),
    fileName: fileMatch ? fileMatch[1] : null,
  };
}

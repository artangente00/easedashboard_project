/**
 * FastAPI REST API Client
 * Typed fetch wrapper with JWT auth for calling the FastAPI backend.
 * Replaces all direct Supabase data access.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1';

export class ApiError extends Error {
  status: number;
  statusText: string;
  body: any;

  constructor(response: Response, body?: any) {
    super(`API Error: ${response.status} ${response.statusText}`);
    this.name = 'ApiError';
    this.status = response.status;
    this.statusText = response.statusText;
    this.body = body;
  }
}

/**
 * Get the current session token from Cognito.
 */
async function getSessionToken(): Promise<string | null> {
  if (typeof window !== 'undefined') {
    // Client-side: use Amplify session (tokens are in HttpOnly cookies + Amplify store)
    try {
      const { fetchAuthSession } = await import('@aws-amplify/auth');
      const session = await Promise.race([
        fetchAuthSession(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Session fetch timeout')), 5000)
        ),
      ]);
      const token = session.tokens?.idToken?.toString();
      if (token) return token;
    } catch {
      // Amplify session not available or timed out
    }

    // Fallback: trigger server-side refresh (reads HttpOnly refresh token cookie)
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.idToken) return data.idToken;
      }
    } catch {
      // Refresh failed
    }
  }

  // Server-side: read from HttpOnly cookie via next/headers
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('cognitoIdToken')?.value;
    if (token) return token;
  } catch {
    // Not in server context
  }

  return null;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: any;
  /** Skip JSON content-type (for FormData uploads) */
  raw?: boolean;
}

/**
 * Core API client function.
 * Sends authenticated requests to the FastAPI backend.
 */
export async function apiClient<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { params, body, raw, ...fetchOptions } = options;

  // Build URL with query params
  let url = `${API_BASE}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  // Get auth token
  const token = await getSessionToken();

  // Build headers
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!raw) {
    headers['Content-Type'] = 'application/json';
  }
  // Merge with any user-provided headers
  if (fetchOptions.headers) {
    Object.assign(headers, fetchOptions.headers);
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
    body: raw ? body : body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let errorBody: any;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text().catch(() => null);
    }
    throw new ApiError(response, errorBody);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// ─── Convenience Methods ─────────────────────────────────────────────────────

export const api = {
  get: <T = any>(endpoint: string, params?: Record<string, any>) =>
    apiClient<T>(endpoint, { method: 'GET', params }),

  post: <T = any>(endpoint: string, body?: any) =>
    apiClient<T>(endpoint, { method: 'POST', body }),

  patch: <T = any>(endpoint: string, body?: any) =>
    apiClient<T>(endpoint, { method: 'PATCH', body }),

  put: <T = any>(endpoint: string, body?: any) =>
    apiClient<T>(endpoint, { method: 'PUT', body }),

  delete: <T = any>(endpoint: string) =>
    apiClient<T>(endpoint, { method: 'DELETE' }),

  /** Upload a file via multipart form data */
  upload: <T = any>(endpoint: string, formData: FormData) =>
    apiClient<T>(endpoint, { method: 'POST', body: formData, raw: true }),
};

// ─── Pagination Types ────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

// ─── Server-side API client (for Next.js API routes during transition) ───────

/**
 * Server-side API client that uses service-level auth.
 * Used by Next.js API routes that need to call FastAPI.
 */
export async function serverApiClient<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { params, body, raw, ...fetchOptions } = options;

  let url = `${API_BASE}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {};
  // Use service API key for server-to-server calls
  const serviceKey = process.env.FASTAPI_SERVICE_KEY;
  if (serviceKey) {
    headers['X-Service-Key'] = serviceKey;
  }
  // Fallback: pass the user's Cognito JWT as Bearer (reads cognitoIdToken cookie)
  // This covers cases where the service key is wrong/missing — FastAPI will
  // accept the user's JWT directly and apply proper tenant context.
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const jwt = cookieStore.get('cognitoIdToken')?.value;
    if (jwt) headers['Authorization'] = `Bearer ${jwt}`;
  } catch {
    // Not in server context or cookie unavailable
  }
  if (!raw) {
    headers['Content-Type'] = 'application/json';
  }
  if (fetchOptions.headers) {
    Object.assign(headers, fetchOptions.headers);
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
    body: raw ? body : body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let errorBody: any;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text().catch(() => null);
    }
    throw new ApiError(response, errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export const serverApi = {
  get: <T = any>(endpoint: string, params?: Record<string, any>) =>
    serverApiClient<T>(endpoint, { method: 'GET', params }),

  post: <T = any>(endpoint: string, body?: any) =>
    serverApiClient<T>(endpoint, { method: 'POST', body }),

  patch: <T = any>(endpoint: string, body?: any) =>
    serverApiClient<T>(endpoint, { method: 'PATCH', body }),

  put: <T = any>(endpoint: string, body?: any) =>
    serverApiClient<T>(endpoint, { method: 'PUT', body }),

  delete: <T = any>(endpoint: string) =>
    serverApiClient<T>(endpoint, { method: 'DELETE' }),

  upload: <T = any>(endpoint: string, formData: FormData) =>
    serverApiClient<T>(endpoint, { method: 'POST', body: formData, raw: true }),
};

import { type FieldError, type ProblemDetails } from './types';

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const TOKEN_KEY = 'ticketly.accessToken';
export const AUTH_EXPIRED_EVENT = 'ticketly:auth-expired';

/** Any non-2xx answer (or no answer at all), with the API's stable error code. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** First message for a field, for inline form errors. */
  forField(field: string): string | undefined {
    return this.fieldErrors.find((e) => e.field === field)?.messages[0];
  }
}

export const tokenStore = {
  get: (): string | null => safely(() => localStorage.getItem(TOKEN_KEY)),
  set: (token: string): void => void safely(() => localStorage.setItem(TOKEN_KEY, token)),
  clear: (): void => void safely(() => localStorage.removeItem(TOKEN_KEY)),
};

type Query = Record<string, string | number | undefined | null>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = tokenStore.get();
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}${toQueryString(options.query)}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  const problem = await readProblem(response);
  if (response.status === 401 && token) {
    // The session is no longer valid: forget it everywhere, once.
    tokenStore.clear();
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
  throw new ApiError(response.status, problem.code, problem.detail, problem.errors);
}

async function readProblem(
  response: Response,
): Promise<Pick<ProblemDetails, 'code' | 'detail' | 'errors'>> {
  try {
    const body = (await response.json()) as Partial<ProblemDetails>;
    return {
      code: body.code ?? `HTTP_${response.status}`,
      detail: body.detail ?? response.statusText,
      errors: body.errors,
    };
  } catch {
    return { code: `HTTP_${response.status}`, detail: response.statusText || 'Request failed' };
  }
}

function toQueryString(query?: Query): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function safely<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null; // storage can be unavailable (private mode, blocked cookies)
  }
}

function normalizeApiOrigin(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  return trimmed.replace(/\/api\/v1$/i, "");
}

export const API_ORIGIN = normalizeApiOrigin(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
);

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_ORIGIN}${normalizedPath}`;
}

export interface ValidationFieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: ValidationFieldError[];

  constructor(message: string, status: number, details?: ValidationFieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface ApiRequestOptions extends Omit<RequestInit, "headers"> {
  token?: string | null;
  headers?: Record<string, string>;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { token, headers = {}, ...rest } = options;
  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(path), {
    ...rest,
    headers: requestHeaders,
    signal: rest.signal ?? AbortSignal.timeout(20_000),
  });

  const payload = (await response.json().catch(() => null)) as
    | {
        success?: boolean;
        error?: string;
        message?: string;
        details?: ValidationFieldError[];
      }
    | null;

  if (!response.ok) {
    const message = payload?.error || payload?.message || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, payload?.details);
  }

  return payload as T;
}

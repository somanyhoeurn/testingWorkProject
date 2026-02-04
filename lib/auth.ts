export const API_BASE_URL = "http://localhost:8080";

export type Role = "CUSTOMER_READ" | "CUSTOMER_WRITE";

export type RegisterRequest = {
  username: string;
  password: string;
  roles: Role[];
};

export type LoginRequest = {
  username: string;
  password: string;
};

export type ApiStatus = {
  code: string;
  message: string;
};

export type ApiEnvelope<T> = {
  data: T;
  status: ApiStatus;
};

export type LoginUser = {
  id: number;
  roles: string[];
  username: string;
};

export type LoginData = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: LoginUser;
};

export type RegisterData = {
  id: number;
  roles: string[];
  username: string;
};

export type LoginResponse = ApiEnvelope<LoginData>;
export type RegisterResponse = ApiEnvelope<RegisterData>;

export type ApiError = {
  status: number;
  message: string;
  details?: unknown;
};

const TOKEN_STORAGE_KEY = "auth_token";
const ROLES_STORAGE_KEY = "auth_roles";
const EXPIRES_AT_STORAGE_KEY = "auth_expires_at";

function canUseLocalStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeLocalStorageGet(key: string): string | null {
  if (!canUseLocalStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalStorageSet(key: string, value: string) {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function safeLocalStorageRemove(key: string) {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    return;
  }
}

export function saveAuth(token: string, roles?: string[], expiresAt?: number) {
  safeLocalStorageSet(TOKEN_STORAGE_KEY, token);
  if (roles) {
    safeLocalStorageSet(ROLES_STORAGE_KEY, JSON.stringify(roles));
  }
  if (typeof expiresAt === "number" && Number.isFinite(expiresAt)) {
    safeLocalStorageSet(EXPIRES_AT_STORAGE_KEY, String(expiresAt));
  }

  if (typeof document !== "undefined") {
    document.cookie = `${TOKEN_STORAGE_KEY}=${encodeURIComponent(token)}; Path=/; SameSite=Lax`;
    if (roles) {
      document.cookie = `${ROLES_STORAGE_KEY}=${encodeURIComponent(JSON.stringify(roles))}; Path=/; SameSite=Lax`;
    }
    if (typeof expiresAt === "number" && Number.isFinite(expiresAt)) {
      document.cookie = `${EXPIRES_AT_STORAGE_KEY}=${encodeURIComponent(String(expiresAt))}; Path=/; SameSite=Lax`;
    }
  }
}

export function clearAuth() {
  safeLocalStorageRemove(TOKEN_STORAGE_KEY);
  safeLocalStorageRemove(ROLES_STORAGE_KEY);
  safeLocalStorageRemove(EXPIRES_AT_STORAGE_KEY);

  if (typeof document !== "undefined") {
    document.cookie = `${TOKEN_STORAGE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
    document.cookie = `${ROLES_STORAGE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
    document.cookie = `${EXPIRES_AT_STORAGE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

export function getExpiresAt(): number | null {
  const raw = safeLocalStorageGet(EXPIRES_AT_STORAGE_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function isTokenExpired(expiresAt: number | null = getExpiresAt()): boolean {
  if (!expiresAt) return false;
  return Date.now() >= expiresAt;
}

export function getToken(): string | null {
  return safeLocalStorageGet(TOKEN_STORAGE_KEY);
}

export function getRoles(): string[] {
  const raw = safeLocalStorageGet(ROLES_STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readErrorBody(res: Response): Promise<{ message: string; details?: unknown }> {
  const contentType = res.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const data: unknown = await res.json();
      const obj = isRecord(data) ? data : null;
      const message =
        typeof obj?.message === "string"
          ? obj.message
          : typeof obj?.error === "string"
            ? obj.error
            : "Request failed";
      return { message, details: data };
    } catch {
      return { message: "Request failed" };
    }
  }

  try {
    const text = await res.text();
    return { message: text || "Request failed" };
  } catch {
    return { message: "Request failed" };
  }
}

async function apiPostJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await readErrorBody(res);
    const apiError: ApiError = {
      status: res.status,
      message: errBody.message,
      details: errBody.details,
    };
    throw apiError;
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }

  return ({} as T);
}

export async function register(req: RegisterRequest): Promise<unknown> {
  return apiPostJson("/api/v1/auth/register", req);
}

export async function login(req: LoginRequest): Promise<LoginResponse> {
  return apiPostJson<LoginResponse>("/api/v1/auth/login", req);
}

export function extractToken(payload: LoginResponse): string | null {
  return typeof payload.data?.accessToken === "string" && payload.data.accessToken
    ? payload.data.accessToken
    : null;
}

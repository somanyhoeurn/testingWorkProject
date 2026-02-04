import type { ApiError, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from "@/lib/auth";

const AUTH_BASE_PATH = "/api/v1/auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readErrorBody(res: Response): Promise<{ message: string; details?: unknown }> {
  const contentType = res.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const data: unknown = await res.json();
      const obj = isRecord(data) ? data : null;
      const statusObj = isRecord(obj?.status) ? obj?.status : null;
      const message =
        (typeof statusObj?.message === "string" && statusObj.message) ||
        (typeof statusObj?.code === "string" && statusObj.code) ||
        (typeof obj?.message === "string" && obj.message) ||
        (typeof obj?.error === "string" && obj.error) ||
        "Request failed";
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
  const res = await fetch(path, {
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

  return {} as T;
}

export async function register(req: RegisterRequest): Promise<RegisterResponse> {
  return apiPostJson<RegisterResponse>(`${AUTH_BASE_PATH}/register`, req);
}

export async function login(req: LoginRequest): Promise<LoginResponse> {
  return apiPostJson<LoginResponse>(`${AUTH_BASE_PATH}/login`, req);
}

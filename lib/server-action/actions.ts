"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import type { CreateCustomerRequest, Customer, UpdateCustomerRequest } from "@/service/customer-service";

const UPSTREAM_BASE_URL = "http://localhost:8080";
const UPSTREAM_PATH = "/api/v1/customers";

export type CreateCustomerActionState =
  | { ok: false; message: string; fieldErrors?: Partial<Record<keyof CreateCustomerRequest, string>> }
  | { ok: true; message: string; customer: Customer };

export type UpdateCustomerActionState =
  | { ok: false; message: string; fieldErrors?: Partial<Record<keyof UpdateCustomerRequest, string>> }
  | { ok: true; message: string; customer: Customer };

export type DeleteCustomerActionState =
  | { ok: false; message: string }
  | { ok: true; message: string; customerId: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function getCookieToken(): Promise<string | null> {
  const store = await cookies();
  const token = store.get("auth_token")?.value;
  return typeof token === "string" && token.length > 0 ? token : null;
}

async function getCookieRoles(): Promise<string[]> {
  const store = await cookies();
  const raw = store.get("auth_roles")?.value;
  if (!raw) return [];

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }

  try {
    const parsed = JSON.parse(decoded);
    return Array.isArray(parsed) ? parsed.filter((r) => typeof r === "string") : [];
  } catch {
    return [];
  }
}

async function requireCustomerWrite(): Promise<{ ok: true } | { ok: false; message: string }> {
  const roles = await getCookieRoles();
  const canWrite = roles.includes("CUSTOMER_WRITE");
  return canWrite ? { ok: true } : { ok: false, message: "You don’t have permission to perform this action." };
}

export async function createCustomerAction(
  _prevState: CreateCustomerActionState | null,
  formData: FormData
): Promise<CreateCustomerActionState> {
  const permission = await requireCustomerWrite();
  if (!permission.ok) return { ok: false, message: permission.message };

  const token = await getCookieToken();

  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "INDIVIDUAL").trim() as CreateCustomerRequest["type"];
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!name || !email || !phone) {
    return { ok: false, message: "Please fill all required fields." };
  }

  const payload: CreateCustomerRequest = {
    name,
    type: type === "CORPORATE" ? "CORPORATE" : "INDIVIDUAL",
    email,
    phone,
  };

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (!upstreamRes.ok) {
    if (typeof responseBody === "string") {
      return { ok: false, message: responseBody || "Failed to create customer" };
    }

    const envelope = isRecord(responseBody) ? responseBody : null;
    const statusObj = isRecord(envelope?.status) ? envelope?.status : null;
    const message =
      (typeof statusObj?.message === "string" && statusObj.message) ||
      (typeof statusObj?.code === "string" && statusObj.code) ||
      "Invalid request data.";

    const dataObj = isRecord(envelope?.data) ? envelope?.data : null;
    const fieldErrors: Partial<Record<keyof CreateCustomerRequest, string>> = {};
    if (dataObj) {
      for (const key of ["name", "type", "email", "phone"] as const) {
        const val = dataObj[key];
        if (typeof val === "string" && val.trim().length > 0) {
          fieldErrors[key] = val;
        }
      }
    }

    return Object.keys(fieldErrors).length
      ? { ok: false, message, fieldErrors }
      : { ok: false, message };
  }

  const customer = (responseBody as { data?: Customer })?.data;
  if (!customer) {
    return { ok: false, message: "Invalid response from server" };
  }

  const message =
    (responseBody as { status?: { message?: string } })?.status?.message ||
    "Customer has been created successfully.";

  revalidatePath("/customers");
  return { ok: true, message, customer };
}

export async function updateCustomerAction(
  _prevState: UpdateCustomerActionState | null,
  formData: FormData
): Promise<UpdateCustomerActionState> {
  const permission = await requireCustomerWrite();
  if (!permission.ok) return { ok: false, message: permission.message };

  const token = await getCookieToken();

  const customerId = Number(formData.get("customerId") ?? 0);
  if (!Number.isFinite(customerId) || customerId <= 0) {
    return { ok: false, message: "Invalid customer." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "INDIVIDUAL").trim() as UpdateCustomerRequest["type"];
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const status = String(formData.get("status") ?? "ACTIVE").trim() as UpdateCustomerRequest["status"];

  if (!name || !email || !phone) {
    return { ok: false, message: "Please fill all required fields." };
  }

  const payload: UpdateCustomerRequest = {
    name,
    type: type === "CORPORATE" ? "CORPORATE" : "INDIVIDUAL",
    email,
    phone,
    status: status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
  };

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}/${customerId}`, {
    method: "PUT",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (!upstreamRes.ok) {
    if (typeof responseBody === "string") {
      return { ok: false, message: responseBody || "Failed to update customer" };
    }

    const envelope = isRecord(responseBody) ? responseBody : null;
    const statusObj = isRecord(envelope?.status) ? envelope?.status : null;
    const message =
      (typeof statusObj?.message === "string" && statusObj.message) ||
      (typeof statusObj?.code === "string" && statusObj.code) ||
      "Invalid request data.";

    const dataObj = isRecord(envelope?.data) ? envelope?.data : null;
    const fieldErrors: Partial<Record<keyof UpdateCustomerRequest, string>> = {};
    if (dataObj) {
      for (const key of ["name", "type", "email", "phone", "status"] as const) {
        const val = dataObj[key];
        if (typeof val === "string" && val.trim().length > 0) {
          fieldErrors[key] = val;
        }
      }
    }

    return Object.keys(fieldErrors).length
      ? { ok: false, message, fieldErrors }
      : { ok: false, message };
  }

  const customer = (responseBody as { data?: Customer })?.data;
  if (!customer) {
    return { ok: false, message: "Invalid response from server" };
  }

  const message =
    (responseBody as { status?: { message?: string } })?.status?.message ||
    "Customer has been updated successfully.";

  revalidatePath("/customers");
  return { ok: true, message, customer };
}

export async function deleteCustomerAction(
  _prevState: DeleteCustomerActionState | null,
  formData: FormData
): Promise<DeleteCustomerActionState> {
  const permission = await requireCustomerWrite();
  if (!permission.ok) return { ok: false, message: permission.message };

  const token = await getCookieToken();

  const customerId = Number(formData.get("customerId") ?? 0);
  if (!Number.isFinite(customerId) || customerId <= 0) {
    return { ok: false, message: "Invalid customer." };
  }

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}/${customerId}`, {
    method: "DELETE",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (!upstreamRes.ok) {
    if (typeof responseBody === "string") {
      return { ok: false, message: responseBody || "Failed to delete customer" };
    }

    const envelope = isRecord(responseBody) ? responseBody : null;
    const statusObj = isRecord(envelope?.status) ? envelope?.status : null;
    const message =
      (typeof statusObj?.message === "string" && statusObj.message) ||
      (typeof statusObj?.code === "string" && statusObj.code) ||
      "Failed to delete customer";

    return { ok: false, message };
  }

  const message =
    (isRecord(responseBody) && isRecord(responseBody.status) && typeof responseBody.status.message === "string" && responseBody.status.message) ||
    "Customer has been deleted successfully.";

  revalidatePath("/customers");
  return { ok: true, message, customerId };
}

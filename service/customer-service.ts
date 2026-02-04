export type ApiStatus = {
  code: string;
  message: string;
};

export type ApiEnvelope<T> = {
  data: T;
  status: ApiStatus;
};

export type CustomerStatus = "ACTIVE" | "INACTIVE" | string;
export type CustomerType = "CORPORATE" | "INDIVIDUAL" | string;

export type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  status: CustomerStatus;
  type: CustomerType;
  createdAt: string;
  updatedAt: string;
};

export type CustomerListData = {
  items: Customer[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

export type CustomerListResponse = ApiEnvelope<CustomerListData>;

export type CreateCustomerRequest = {
  name: string;
  type: "INDIVIDUAL" | "CORPORATE";
  email: string;
  phone: string;
};

export type CreateCustomerResponse = ApiEnvelope<Customer>;

export type UpdateCustomerRequest = {
  name: string;
  type: "INDIVIDUAL" | "CORPORATE";
  email: string;
  phone: string;
  status: "ACTIVE" | "INACTIVE";
};

export type UpdateCustomerResponse = ApiEnvelope<Customer>;

export type CustomerSort = "ASC" | "DESC" | string;

export type GetCustomersOptions = {
  page?: number;
  size?: number;
  search?: string;
  type?: string;
  status?: string;
  customerSort?: CustomerSort;
};

export async function getCustomers(options: GetCustomersOptions = {}): Promise<CustomerListResponse> {
  const { page = 0, size = 20, search, type, status, customerSort } = options;

  const qs = new URLSearchParams({ page: String(page), size: String(size) });
  if (typeof search === "string" && search.trim().length > 0) qs.set("search", search.trim());
  if (typeof type === "string" && type.trim().length > 0) qs.set("type", type.trim());
  if (typeof status === "string" && status.trim().length > 0) qs.set("status", status.trim());
  if (typeof customerSort === "string" && customerSort.trim().length > 0) qs.set("customerSort", customerSort.trim());

  const res = await fetch(`/api/v1/customers?${qs.toString()}`, {
    method: "GET",
    headers: {
      accept: "application/json",
      "cache-control": "no-store",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const contentType = res.headers.get("content-type") ?? "";
    const details = contentType.includes("application/json") ? await res.json() : await res.text();
    throw new Error(typeof details === "string" ? details : JSON.stringify(details));
  }

  return (await res.json()) as CustomerListResponse;
}

export async function createCustomer(payload: CreateCustomerRequest): Promise<CreateCustomerResponse> {
  const res = await fetch("/api/v1/customers", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const contentType = res.headers.get("content-type") ?? "";
    const details = contentType.includes("application/json") ? await res.json() : await res.text();
    throw new Error(typeof details === "string" ? details : JSON.stringify(details));
  }

  return (await res.json()) as CreateCustomerResponse;
}

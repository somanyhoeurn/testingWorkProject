import { NextResponse } from "next/server";

const UPSTREAM_BASE_URL = "http://localhost:8080";
const UPSTREAM_PATH = "/api/v1/customers";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: "GET, POST, DELETE, OPTIONS",
    },
  });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const upstreamUrl = new URL(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}`);

  url.searchParams.forEach((value, key) => {
    upstreamUrl.searchParams.set(key, value);
  });

  const cookieHeader = req.headers.get("cookie") ?? "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;

  const upstreamRes = await fetch(upstreamUrl.toString(), {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (typeof responseBody === "string") {
    return new NextResponse(responseBody, {
      status: upstreamRes.status,
      headers: {
        "content-type": contentType || "text/plain",
        "cache-control": "no-store",
      },
    });
  }

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const cookieHeader = req.headers.get("cookie") ?? "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;

  const customerIdFromQuery = url.searchParams.get("customerId") ?? url.searchParams.get("id");

  let customerIdFromBody: string | null = null;
  try {
    const body = (await req.json()) as unknown;
    if (typeof body === "object" && body !== null) {
      const anyBody = body as Record<string, unknown>;
      const val = anyBody.customerId ?? anyBody.id;
      if (typeof val === "string" || typeof val === "number") {
        customerIdFromBody = String(val);
      }
    }
  } catch {
    customerIdFromBody = null;
  }

  const customerId = String(customerIdFromQuery ?? customerIdFromBody ?? "").trim();
  if (!customerId) {
    return NextResponse.json(
      { status: { code: "BAD_REQUEST", message: "customerId is required" }, data: null },
      { status: 400 }
    );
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

  if (typeof responseBody === "string") {
    return new NextResponse(responseBody, {
      status: upstreamRes.status,
      headers: {
        "content-type": contentType || "text/plain",
        "cache-control": "no-store",
      },
    });
  }

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;

  let body: unknown = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (typeof responseBody === "string") {
    return new NextResponse(responseBody, {
      status: upstreamRes.status,
      headers: {
        "content-type": contentType || "text/plain",
        "cache-control": "no-store",
      },
    });
  }

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

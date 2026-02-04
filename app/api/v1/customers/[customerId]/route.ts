import { NextResponse } from "next/server";

const UPSTREAM_BASE_URL = "http://localhost:8080";
const UPSTREAM_PATH = "/api/v1/customers";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: "PUT, DELETE, OPTIONS",
    },
  });
}

export async function PUT(req: Request, context: { params: { customerId: string } }) {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;

  let body: unknown = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}/${context.params.customerId}`, {
    method: "PUT",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (typeof responseBody === "string") {
    return new NextResponse(responseBody, {
      status: upstreamRes.status,
      headers: {
        "content-type": contentType || "text/plain",
      },
    });
  }

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
  });
}

export async function DELETE(req: Request, context: { params: { customerId: string } }) {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}/${context.params.customerId}`, {
    method: "DELETE",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    },
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  if (typeof responseBody === "string") {
    return new NextResponse(responseBody, {
      status: upstreamRes.status,
      headers: {
        "content-type": contentType || "text/plain",
      },
    });
  }

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
  });
}

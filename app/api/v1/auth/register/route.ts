import { NextResponse } from "next/server";

const UPSTREAM_BASE_URL = "http://localhost:8080";
const UPSTREAM_PATH = "/api/v1/auth/register";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: "POST, OPTIONS",
    },
  });
}

export async function POST(req: Request) {
  const body = await req.text();

  const upstreamRes = await fetch(`${UPSTREAM_BASE_URL}${UPSTREAM_PATH}`, {
    method: "POST",
    headers: {
      "content-type": req.headers.get("content-type") ?? "application/json",
    },
    body,
  });

  const contentType = upstreamRes.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json") ? await upstreamRes.json() : await upstreamRes.text();

  return NextResponse.json(responseBody, {
    status: upstreamRes.status,
  });
}

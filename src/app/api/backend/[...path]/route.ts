import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const backendApiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function forwardRequest(request: NextRequest, context: RouteContext) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json(
      { success: false, message: "Requests from this origin are not allowed." },
      { status: 403 },
    );
  }

  const { path } = await context.params;
  const requestedPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const isHealthCheck = requestedPath === "health";
  const targetUrl = isHealthCheck
    ? new URL("/health", backendApiUrl)
    : new URL(`${backendApiUrl.replace(/\/+$/, "")}/${requestedPath}${request.nextUrl.search}`);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  headers.delete("connection");
  headers.delete("origin");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    const backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });
    const responseHeaders = new Headers();
    const contentType = backendResponse.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    const cacheControl = backendResponse.headers.get("cache-control");
    if (cacheControl) responseHeaders.set("cache-control", cacheControl);
    for (const cookie of backendResponse.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    const body = [204, 304].includes(backendResponse.status)
      ? null
      : await backendResponse.arrayBuffer();
    return new NextResponse(body, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error && error.name === "AbortError"
            ? "The Kajkorbo API request timed out. Please try again."
            : "The Kajkorbo API is not reachable yet. Please try again shortly.",
      },
      { status: error instanceof Error && error.name === "AbortError" ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}

export const GET = forwardRequest;
export const POST = forwardRequest;
export const PATCH = forwardRequest;
export const DELETE = forwardRequest;

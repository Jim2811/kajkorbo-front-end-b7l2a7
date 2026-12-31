export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
};

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

let accessToken: string | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

export function clearApiAccessToken() {
  accessToken = null;
}

export async function waitForBackend(
  onProgress?: (message: string) => void,
): Promise<void> {
  const attempts = 3;
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    onProgress?.("Connecting to the Kajkorbo API. The service may take a little time to wake up.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const response = await fetch("/api/backend/health", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (response.ok) return;
      lastError = new Error(`Backend health check returned ${response.status}`);
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeout);
    }

    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }

  throw new Error(
    lastError instanceof Error && lastError.name !== "AbortError"
      ? "Could not reach the Kajkorbo API after several attempts. Check the backend service and try again."
      : "The Kajkorbo API is taking too long to wake up. Please wait a minute and try again.",
  );
}

export async function apiClient<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    !(typeof FormData !== "undefined" && options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const requestUrl =
    typeof window === "undefined" ? `${apiUrl}${path}` : `/api/backend${path}`;
  const response = await fetch(requestUrl, {
    ...options,
    credentials: "include",
    headers,
  });

  const body = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | { message?: string }
    | null;

  if (!response.ok) {
    throw new ApiClientError(
      body && "message" in body && body.message
        ? body.message
        : `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return body as T;
}

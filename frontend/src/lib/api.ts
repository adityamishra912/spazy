const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed: ${response.status}`;
  // A response body is a one-use stream. Read it exactly once, then parse it.
  const raw = await response.text();
  if (!raw) return fallback;

  try {
    const body: unknown = JSON.parse(raw);
    if (body && typeof body === "object") {
      const value = body as { message?: unknown; error?: unknown; detail?: unknown };
      if (typeof value.message === "string") return value.message;
      if (typeof value.detail === "string") return value.detail;
      if (typeof value.error === "string") return value.error;
    }
  } catch {
    // Spring Security may return an HTML or plain-text error page.
  }
  return raw.length > 500 ? raw.slice(0, 500) : raw;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };

  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrfResponse = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!csrfResponse.ok) {
      throw new Error(await readErrorMessage(csrfResponse));
    }
    const csrf = await csrfResponse.json() as { token?: string };
    if (!csrf.token) throw new Error("The server did not provide a CSRF token. Refresh and try again.");
    headers["X-XSRF-TOKEN"] = csrf.token;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    method,
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

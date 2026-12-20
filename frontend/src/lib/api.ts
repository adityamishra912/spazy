const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrfResponse = await fetch(`${API_BASE_URL}/api/auth/csrf`, { credentials: "include" });
    if (!csrfResponse.ok) throw new Error("Could not initialize a secure session. Refresh and try again.");
    const csrf = await csrfResponse.json() as { token: string };
    headers["X-XSRF-TOKEN"] = csrf.token;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, method, credentials: "include", headers });
  if (!response.ok) {
    let message = `Request failed: ${response.status}`;
    try { const body = await response.json(); message = body.message ?? body.error ?? message; }
    catch { const body = await response.text(); if (body) message = body; }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
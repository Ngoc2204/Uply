const TOKEN_KEY = "uply_access_token";

let refreshing: Promise<boolean> | null = null;

/** Exchanges the HttpOnly refresh cookie for a new access token. */
async function refreshAccessToken(staleToken: string) {
  const response = await fetch("/api/v1/auth/refresh", {
    method: "POST",
    credentials: "include",
  });
  if (response.ok) {
    const { accessToken } = (await response.json()) as { accessToken: string };
    localStorage.setItem(TOKEN_KEY, accessToken);
    return true;
  }
  // Another tab may have rotated the cookie first and stored a new token.
  const current = localStorage.getItem(TOKEN_KEY);
  if (current && current !== staleToken) return true;
  if (response.status === 401) localStorage.removeItem(TOKEN_KEY);
  return false;
}

/**
 * fetch with the access token attached. Access tokens live for 15 minutes, so a
 * 401 triggers one refresh (shared by parallel requests) and one retry.
 */
export async function apiFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = localStorage.getItem(TOKEN_KEY);
  const response = await send(url, options, token);
  if (response.status !== 401 || !token) return response;

  // Another request may already have refreshed while this one was in flight.
  if (localStorage.getItem(TOKEN_KEY) === token) {
    refreshing ??= refreshAccessToken(token).finally(() => {
      refreshing = null;
    });
    if (!(await refreshing)) return response;
  }
  return send(url, options, localStorage.getItem(TOKEN_KEY));
}

export async function logout() {
  try {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    window.location.assign("/");
  }
}

function send(url: string, options: RequestInit, token: string | null) {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  return fetch(url, { credentials: "include", ...options, headers });
}

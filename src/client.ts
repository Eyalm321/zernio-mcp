const BASE_URL = "https://zernio.com/api";

function getApiKey(): string {
  const key = process.env.ZERNIO_API_KEY;
  if (!key) throw new Error("ZERNIO_API_KEY environment variable is not set");
  return key;
}

// The API key goes only to paths under the API base: refuse a path whose dot segments resolve outside it.
function apiUrl(path: string): URL {
  const url = new URL(`${BASE_URL}${path}`);
  if (url.origin !== new URL(BASE_URL).origin || !url.pathname.startsWith("/api/v1/")) {
    throw new Error(`Refusing request outside the Zernio API: ${path}`);
  }
  return url;
}

export async function zernioRequest<T>(
  method: string,
  path: string,
  body?: Record<string, unknown>,
  params?: Record<string, string | number | boolean | undefined>,
  extraHeaders?: Record<string, string | undefined>
): Promise<T> {
  const url = apiUrl(path);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
  };
  for (const [name, value] of Object.entries(extraHeaders ?? {})) {
    if (value) headers[name] = value;
  }

  const options: RequestInit = {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  };

  const res = await fetch(url.toString(), options);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Zernio API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

// For the endpoints that take a file (multipart/form-data): fetch sets the boundary header itself.
export async function zernioMultipart<T>(
  path: string,
  form: FormData,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const url = apiUrl(path);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  const res = await fetch(url.toString(), {
    method: "POST",
    headers: { Authorization: `Bearer ${getApiKey()}` },
    body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Zernio API error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

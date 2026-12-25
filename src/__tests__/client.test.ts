import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { zernioRequest, zernioMultipart } from "../client.js";

describe("zernioRequest", () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    vi.stubEnv("ZERNIO_API_KEY", "test-api-key");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuses a path whose dot segments resolve outside the API", async () => {
    await expect(zernioRequest("GET", "/v1/../../x")).rejects.toThrow("Refusing request outside the Zernio API");
    await expect(zernioRequest("GET", "/v1/posts/%2e%2e/%2e%2e/%2e%2e/x")).rejects.toThrow("Refusing request outside the Zernio API");
    await expect(zernioMultipart("/v1/../../x", new FormData())).rejects.toThrow("Refusing request outside the Zernio API");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("throws if ZERNIO_API_KEY is not set", async () => {
    vi.stubEnv("ZERNIO_API_KEY", "");
    await expect(zernioRequest("GET", "/v1/test")).rejects.toThrow(
      "ZERNIO_API_KEY environment variable is not set"
    );
  });

  it("makes GET request with correct URL and headers", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ data: "test" }),
    });

    await zernioRequest("GET", "/v1/accounts");

    expect(mockFetch).toHaveBeenCalledWith(
      "https://zernio.com/api/v1/accounts",
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer test-api-key",
          "Content-Type": "application/json",
        },
        body: undefined,
      })
    );
  });

  it("adds the extra headers that have a value and keeps its own", async () => {
    mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

    await zernioRequest("GET", "/v1/accounts", undefined, undefined, { "X-Temp-Token": "temp-1", "X-Connect-Token": undefined });

    const { headers } = mockFetch.mock.lastCall![1];
    expect(headers["X-Temp-Token"]).toBe("temp-1");
    expect(headers).not.toHaveProperty("X-Connect-Token");
    expect(headers.Authorization).toMatch(/^Bearer /);
  });

  it("leaves out an extra header whose value is empty", async () => {
    mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

    await zernioRequest("GET", "/v1/accounts", undefined, undefined, { "X-Temp-Token": "" });

    expect(mockFetch.mock.lastCall![1].headers).not.toHaveProperty("X-Temp-Token");
  });

  it("makes POST request with body", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: "123" }),
    });

    await zernioRequest("POST", "/v1/posts", { content: "hello" });

    expect(mockFetch).toHaveBeenCalledWith(
      "https://zernio.com/api/v1/posts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ content: "hello" }),
      })
    );
  });

  it("appends query params and filters undefined/null/empty values", async () => {
    // Capture the actual URL that fetch receives
    let capturedUrl = "";
    mockFetch.mockImplementation((url: string) => {
      capturedUrl = url;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({}),
      });
    });

    await zernioRequest("GET", "/v1/accounts", undefined, {
      platform: "instagram",
      limit: 10,
      empty: undefined,
      nullVal: undefined,
    });

    const url = new URL(capturedUrl);
    expect(url.searchParams.get("platform")).toBe("instagram");
    expect(url.searchParams.get("limit")).toBe("10");
    expect(url.searchParams.has("empty")).toBe(false);
    expect(url.searchParams.has("nullVal")).toBe(false);
  });

  it("returns parsed JSON on success", async () => {
    const expected = { accounts: [{ id: "1" }] };
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(expected),
    });

    const result = await zernioRequest("GET", "/v1/accounts");
    expect(result).toEqual(expected);
  });

  it("throws on non-2xx response", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve("Unauthorized"),
    });

    await expect(zernioRequest("GET", "/v1/test")).rejects.toThrow(
      "Zernio API error 401: Unauthorized"
    );
  });

  it("handles text() failure gracefully on error", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.reject(new Error("parse failed")),
    });

    await expect(zernioRequest("GET", "/v1/test")).rejects.toThrow(
      "Zernio API error 500:"
    );
  });
});

describe("zernioMultipart", () => {
  const mockFetch = vi.fn();
  const key = "test-api-key";
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    vi.stubEnv("ZERNIO_API_KEY", key);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts the form with auth, no JSON content type, and the query", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 207, json: async () => ({ total: 2 }) });
    const form = new FormData();
    form.append("file", new Blob(["a\r\n"], { type: "text/csv" }), "p.csv");
    expect(await zernioMultipart("/v1/posts/bulk-upload", form, { dryRun: true, skip: undefined })).toEqual({ total: 2 });
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://zernio.com/api/v1/posts/bulk-upload?dryRun=true");
    expect(init.method).toBe("POST");
    expect(Object.keys(init.headers)).toEqual(["Authorization"]);
    expect(init.headers.Authorization.endsWith(key)).toBe(true);
    expect(init.body).toBe(form);
  });

  it("throws the API error text", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 400, text: async () => "too many rows" });
    await expect(zernioMultipart("/v1/posts/bulk-upload", new FormData())).rejects.toThrow("Zernio API error 400: too many rows");
  });
});

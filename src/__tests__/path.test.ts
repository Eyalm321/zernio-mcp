import { describe, it, expect } from "vitest";
import { apiPath } from "../path.js";

describe("apiPath", () => {
  it("leaves plain ids as they are", () => {
    expect(apiPath`/v1/posts/${"abc-123_x"}/edit`).toBe("/v1/posts/abc-123_x/edit");
  });

  it("keeps an id holding / ? # in one path segment", () => {
    expect(apiPath`/v1/posts/${"../accounts?x=1#y"}/edit`).toBe("/v1/posts/..%2Faccounts%3Fx%3D1%23y/edit");
    expect(apiPath`/v1/a/${"x/y"}/b/${"z"}`).toBe("/v1/a/x%2Fy/b/z");
  });

  it("refuses empty, . and .. ids, which URL parsing would collapse", () => {
    expect(() => apiPath`/v1/posts/${".."}/edit`).toThrow("Invalid id in request path");
    expect(() => apiPath`/v1/posts/${"."}/edit`).toThrow("Invalid id in request path");
    expect(() => apiPath`/v1/posts/${""}/edit`).toThrow("Invalid id in request path");
  });

  it("stays under the posts path once resolved", () => {
    const url = new URL(`https://zernio.com/api${apiPath`/v1/posts/${"../../x?y"}/edit`}`);
    expect(url.pathname).toBe("/api/v1/posts/..%2F..%2Fx%3Fy/edit");
    expect(url.search).toBe("");
  });
});

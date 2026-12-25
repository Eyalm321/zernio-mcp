import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { validationTools } from "../../tools/validation.js";

const mockRequest = vi.mocked(zernioRequest);

describe("validationTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 4 tools", () => {
    expect(validationTools).toHaveLength(4);
  });

  it("has no duplicate tool names", () => {
    const names = validationTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_validate_post_length", () => {
    const tool = validationTools.find((t) => t.name === "zernio_validate_post_length")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await (tool.handler as any)({ content: "Hello world" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/tools/validate/post-length", { text: "Hello world" });
    });
  });

  describe("zernio_validate_post", () => {
    const tool = validationTools.find((t) => t.name === "zernio_validate_post")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const post = { content: "Check this out", platforms: [{ platform: "instagram", accountId: "acc-1" }], mediaItems: [{ type: "image" as const, url: "https://x/i.png" }] };
      await (tool.handler as any)(post);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/tools/validate/post", post);
    });

    it("needs at least one platform", () => {
      expect(tool.inputSchema.safeParse({ platforms: [{ platform: "instagram" }] }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ platforms: [] }).success).toBe(false);
    });
  });

  describe("zernio_validate_media", () => {
    const tool = validationTools.find((t) => t.name === "zernio_validate_media")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await (tool.handler as any)({ url: "https://x/i.png" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/tools/validate/media", { url: "https://x/i.png" });
    });
  });

  describe("zernio_validate_subreddit", () => {
    const tool = validationTools.find((t) => t.name === "zernio_validate_subreddit")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await (tool.handler as any)({ subreddit: "javascript", accountId: "acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/tools/validate/subreddit", undefined, {
        name: "javascript",
        accountId: "acc-1",
      });
    });
  });
});

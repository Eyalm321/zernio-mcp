import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { reviewTools } from "../../tools/reviews.js";

const mockRequest = vi.mocked(zernioRequest);

describe("reviewTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 3 tools", () => {
    expect(reviewTools).toHaveLength(3);
  });

  it("has no duplicate tool names", () => {
    const names = reviewTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_list_reviews", () => {
    const tool = reviewTools.find((t) => t.name === "zernio_list_reviews")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly with all params", async () => {
      const filter = {
        profileId: "prof-1",
        accountId: "acc-1",
        platform: "googlebusiness" as const,
        minRating: 1,
        maxRating: 3,
        hasReply: false,
        sortBy: "rating" as const,
        sortOrder: "asc" as const,
        limit: 10,
        cursor: "next-1",
      };
      await tool.handler(filter);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/inbox/reviews", undefined, filter);
    });

    it("takes only a platform that has reviews", () => {
      expect(tool.inputSchema.safeParse({ platform: "facebook" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ platform: "instagram" }).success).toBe(false);
    });

    it("takes a limit up to 50", () => {
      expect(tool.inputSchema.safeParse({ limit: 50 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ limit: 51 }).success).toBe(false);
    });

    it("handles optional params as undefined", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/inbox/reviews", undefined, {
        accountId: undefined,
        platform: undefined,
        minRating: undefined,
        sortBy: undefined,
        limit: undefined,
      });
    });

    it("accepts only the API sortBy values (date, rating)", () => {
      expect(tool.inputSchema.safeParse({ sortBy: "date" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ sortBy: "rating" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ sortBy: "recent" }).success).toBe(false);
    });
  });

  describe("zernio_reply_to_review", () => {
    const tool = reviewTools.find((t) => t.name === "zernio_reply_to_review")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ reviewId: "rev-1", accountId: "acc-1", message: "Thank you!" });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/inbox/reviews/rev-1/reply",
        { accountId: "acc-1", message: "Thank you!" }
      );
    });
  });

  describe("zernio_delete_review_reply", () => {
    const tool = reviewTools.find((t) => t.name === "zernio_delete_review_reply")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ reviewId: "rev-1", accountId: "acc-1" });
      expect(mockRequest).toHaveBeenCalledWith(
        "DELETE",
        "/v1/inbox/reviews/rev-1/reply",
        { accountId: "acc-1" }
      );
    });
  });
});

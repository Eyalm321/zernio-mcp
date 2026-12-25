import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { broadcastTools } from "../../tools/broadcasts.js";

const mockRequest = vi.mocked(zernioRequest);

describe("broadcastTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 7 tools", () => {
    expect(broadcastTools).toHaveLength(7);
  });

  it("has no duplicate tool names", () => {
    const names = broadcastTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_list_broadcasts", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_list_broadcasts")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      const filter = { profileId: "prof-1", status: "completed" as const, platform: "sms", limit: 10, skip: 20 };
      await tool.handler(filter);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/broadcasts", undefined, filter);
    });

    it("takes only a status the API knows", () => {
      expect(tool.inputSchema.safeParse({ status: "completed" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ status: "sent" }).success).toBe(false);
    });
  });

  describe("zernio_get_broadcast", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_get_broadcast")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ broadcastId: "bc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/broadcasts/bc-123");
    });
  });

  describe("zernio_create_broadcast", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_create_broadcast")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const broadcast = { profileId: "prof-1", accountId: "acc-1", platform: "telegram" as const, name: "Promo" };
      await tool.handler({ ...broadcast, message: "Hello!", tags: ["vip"], isSubscribed: true });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/broadcasts", {
        ...broadcast,
        message: { text: "Hello!" },
        segmentFilters: { tags: ["vip"], isSubscribed: true },
      });
    });

    it("sends no segment when none is given", async () => {
      await tool.handler({ profileId: "prof-1", accountId: "acc-1", platform: "sms", name: "Promo", message: "Hello!" });
      expect(mockRequest.mock.calls[0][2]!.segmentFilters).toBeUndefined();
    });

    it("sends the segment for isSubscribed false alone", async () => {
      await tool.handler({ profileId: "prof-1", accountId: "acc-1", platform: "sms", name: "Promo", message: "Hello!", isSubscribed: false });
      expect(mockRequest.mock.calls[0][2]!.segmentFilters).toEqual({ isSubscribed: false });
    });

    it("sends the segment for tags alone", async () => {
      await tool.handler({ profileId: "prof-1", accountId: "acc-1", platform: "sms", name: "Promo", message: "Hello!", tags: ["vip"] });
      expect(mockRequest.mock.calls[0][2]!.segmentFilters).toEqual({ tags: ["vip"] });
    });

    it("does not take whatsapp, which needs a message template", () => {
      const input = { profileId: "p", accountId: "a", name: "n", message: "m" };
      expect(tool.inputSchema.safeParse({ ...input, platform: "sms" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...input, platform: "whatsapp" }).success).toBe(false);
    });
  });

  describe("zernio_schedule_broadcast", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_schedule_broadcast")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ broadcastId: "bc-123", scheduledAt: "2024-12-01T10:00:00Z" });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/broadcasts/bc-123/schedule",
        { scheduledAt: "2024-12-01T10:00:00Z" }
      );
    });
  });

  describe("zernio_send_broadcast", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_send_broadcast")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ broadcastId: "bc-123" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/broadcasts/bc-123/send");
    });
  });

  describe("zernio_cancel_broadcast", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_cancel_broadcast")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ broadcastId: "bc-123" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/broadcasts/bc-123/cancel");
    });
  });

  describe("zernio_get_broadcast_recipients", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_get_broadcast_recipients")!;

    it("exists with correct name and description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ broadcastId: "bc-123", limit: 100 });
      expect(mockRequest).toHaveBeenCalledWith(
        "GET",
        "/v1/broadcasts/bc-123/recipients",
        undefined,
        { limit: 100 }
      );
    });
  });
});

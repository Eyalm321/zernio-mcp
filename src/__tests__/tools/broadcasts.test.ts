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

  it("exports 8 tools", () => {
    expect(broadcastTools).toHaveLength(8);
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

    it("filters by delivery status and pages", async () => {
      await tool.handler({ broadcastId: "bc-123", status: "failed", limit: 50, skip: 50 });
      expect(mockRequest.mock.calls[0][3]).toEqual({ status: "failed", limit: 50, skip: 50 });
      expect(tool.inputSchema.safeParse({ broadcastId: "bc-123", status: "bounced" }).success).toBe(false);
    });

    it.each(["pending", "sent", "delivered", "read", "failed"])("takes the status %s", (status) => {
      expect(tool.inputSchema.safeParse({ broadcastId: "bc-123", status }).success).toBe(true);
    });

    it("says that one answer may not be the whole list", () => {
      expect(tool.description).toContain("50 unless you set limit");
      expect(tool.description).toContain("pagination.hasMore");
      expect(tool.description).toContain("summary.total");
    });
  });

  describe("zernio_add_broadcast_recipients", () => {
    const tool = broadcastTools.find((t) => t.name === "zernio_add_broadcast_recipients")!;

    it.each([
      { contactIds: ["6501a2b3c4d5e6f708192a3b"] },
      { phones: ["+15551234567"] },
      { useSegment: true },
    ])("sends %o alone", async (recipients) => {
      await tool.handler({ broadcastId: "bc-123", ...recipients });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/broadcasts/bc-123/recipients", recipients);
    });

    it.each([{}, { contactIds: [] }, { phones: [] }, { useSegment: false }])("refuses %o, which adds no one", async (recipients) => {
      await expect(tool.handler({ broadcastId: "bc-123", ...recipients })).rejects.toThrow("Give contactIds, phones or useSegment");
      expect(mockRequest).not.toHaveBeenCalled();
    });

    it.each(["contactIds", "phones"])("takes %s only with an entry in it", (list) => {
      expect(tool.inputSchema.safeParse({ broadcastId: "bc-123", [list]: ["x"] }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ broadcastId: "bc-123", [list]: [] }).success).toBe(false);
    });

    it("says whom each input may reach, and that a scheduled broadcast needs no further step", () => {
      const { phones, useSegment } = tool.inputSchema.shape;
      expect(phones.description).toContain("at most 20,000");
      expect(phones.description).toContain("creates a contact");
      expect(phones.description).toContain("agreed to get messages");
      expect(useSegment.description).toContain("may add every contact");
      expect(useSegment.description).toContain("isSubscribed: true");
      expect(tool.description).toContain("already scheduled");
    });
  });

  it.each(["zernio_list_broadcasts", "zernio_get_broadcast_recipients"])("%s takes only a whole skip, from 0 up", (name) => {
    const { inputSchema } = broadcastTools.find((t) => t.name === name)!;
    expect(inputSchema.safeParse({ broadcastId: "bc-123", skip: 0 }).success).toBe(true);
    expect(inputSchema.safeParse({ broadcastId: "bc-123", skip: 1.5 }).success).toBe(false);
    expect(inputSchema.safeParse({ broadcastId: "bc-123", skip: -1 }).success).toBe(false);
  });

  it.each(["zernio_send_broadcast", "zernio_schedule_broadcast"])("%s asks for the user's OK on the message and the whole list", (name) => {
    const { description } = broadcastTools.find((t) => t.name === name)!;
    expect(description).toMatch(/check the message and the whole recipient list,? and get the user's OK/i);
  });
});

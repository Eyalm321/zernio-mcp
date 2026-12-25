import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { queueTools } from "../../tools/queue.js";

const mockRequest = vi.mocked(zernioRequest);

describe("queueTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 6 tools", () => {
    expect(queueTools).toHaveLength(6);
  });

  it("has no duplicate tool names", () => {
    const names = queueTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_list_queue_slots", () => {
    const tool = queueTools.find((t) => t.name === "zernio_list_queue_slots")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", queueId: "q-1", all: true });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/queue/slots", undefined, {
        profileId: "prof-1",
        queueId: "q-1",
        all: true,
      });
    });
  });

  describe("zernio_create_queue_slot", () => {
    const tool = queueTools.find((t) => t.name === "zernio_create_queue_slot")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const queue = { profileId: "prof-1", name: "Evenings", timezone: "America/New_York", slots: [{ dayOfWeek: 1, time: "09:00" }], active: true };
      await tool.handler(queue);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/queue/slots", queue);
    });

    it("takes slot times as HH:mm on a day from 0 to 6", () => {
      const slots = (dayOfWeek: number, time: string) => tool.inputSchema.shape.slots.safeParse([{ dayOfWeek, time }]).success;
      expect(slots(0, "00:00")).toBe(true);
      expect(slots(6, "23:59")).toBe(true);
      expect(slots(7, "09:00")).toBe(false);
      expect(slots(1, "24:00")).toBe(false);
      expect(slots(1, "9:00")).toBe(false);
    });
  });

  describe("zernio_update_queue_slot", () => {
    const tool = queueTools.find((t) => t.name === "zernio_update_queue_slot")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const queue = {
        profileId: "prof-1", queueId: "q-1", timezone: "America/New_York", slots: [{ dayOfWeek: 1, time: "09:00" }],
        name: "Mornings", active: true, setAsDefault: false, reshuffleExisting: true,
      };
      await tool.handler(queue);
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/queue/slots", queue);
    });

    it.each([undefined, "", " "])("sends nothing without a queueId (%j): the API would rewrite the default queue", async (queueId) => {
      expect(tool.inputSchema.shape.queueId.safeParse(queueId?.trim()).success).toBe(false);
      await expect(
        tool.handler({ profileId: "prof-1", queueId: queueId as string, timezone: "UTC", slots: [{ dayOfWeek: 1, time: "09:00" }] })
      ).rejects.toThrow("queueId is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_delete_queue_slot", () => {
    const tool = queueTools.find((t) => t.name === "zernio_delete_queue_slot")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", queueId: "q-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/queue/slots", undefined, {
        profileId: "prof-1",
        queueId: "q-1",
      });
    });

    it.each([undefined, "", " "])("sends nothing without a queueId (%j): the API would delete every queue", async (queueId) => {
      expect(tool.inputSchema.shape.queueId.safeParse(queueId?.trim()).success).toBe(false);
      await expect(tool.handler({ profileId: "prof-1", queueId: queueId as string })).rejects.toThrow("queueId is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_preview_queue", () => {
    const tool = queueTools.find((t) => t.name === "zernio_preview_queue")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", queueId: "q-1", count: 7 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/queue/preview", undefined, {
        profileId: "prof-1",
        queueId: "q-1",
        count: 7,
      });
    });

    it("takes a count up to 100", () => {
      expect(tool.inputSchema.safeParse({ profileId: "p", count: 100 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ profileId: "p", count: 101 }).success).toBe(false);
    });
  });

  describe("zernio_get_next_queue_slot", () => {
    const tool = queueTools.find((t) => t.name === "zernio_get_next_queue_slot")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", queueId: "q-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/queue/next-slot", undefined, {
        profileId: "prof-1",
        queueId: "q-1",
      });
    });
  });
});

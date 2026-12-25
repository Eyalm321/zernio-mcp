import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { automationTools } from "../../tools/automations.js";

const mockRequest = vi.mocked(zernioRequest);

describe("automationTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 6 tools", () => {
    expect(automationTools).toHaveLength(6);
  });

  it("has no duplicate tool names", () => {
    const names = automationTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("has a description for every tool", () => {
    for (const tool of automationTools) expect(tool.description).toBeTruthy();
  });

  describe("zernio_list_automations", () => {
    const tool = automationTools.find((t) => t.name === "zernio_list_automations")!;

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/comment-automations", undefined, { profileId: "prof-1" });
    });
  });

  describe("zernio_get_automation", () => {
    const tool = automationTools.find((t) => t.name === "zernio_get_automation")!;

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ automationId: "auto-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/comment-automations/auto-123");
    });
  });

  describe("zernio_create_automation", () => {
    const tool = automationTools.find((t) => t.name === "zernio_create_automation")!;

    it("calls zernioRequest correctly", async () => {
      const automation = {
        profileId: "prof-1",
        accountId: "acc-1",
        name: "Auto Reply",
        keywords: ["price", "cost"],
        matchMode: "word" as const,
        platformPostId: "178",
        dmMessage: "Check our pricing page!",
        commentReply: "Sent you a DM",
        isActive: false,
      };
      await tool.handler(automation);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/comment-automations", automation);
    });

    it("asks for keywords, since an automation without them answers every comment", () => {
      const input = { profileId: "p", accountId: "a", name: "n" };
      expect(tool.inputSchema.safeParse(input).success).toBe(false);
      expect(tool.inputSchema.safeParse({ ...input, keywords: [] }).success).toBe(true);
    });

    it("refuses an empty platformPostId, which would mean every post", () => {
      const input = { profileId: "p", accountId: "a", name: "n", keywords: ["price"] };
      expect(tool.inputSchema.safeParse({ ...input, platformPostId: "178" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...input, platformPostId: "" }).success).toBe(false);
    });
  });

  describe("zernio_update_automation", () => {
    const tool = automationTools.find((t) => t.name === "zernio_update_automation")!;

    it("calls zernioRequest correctly", async () => {
      const changes = {
        name: "Updated",
        keywords: ["new"],
        matchMode: "exact" as const,
        platformPostId: "179",
        dmMessage: "New DM",
        commentReply: "New reply",
        isActive: false,
      };
      await tool.handler({ automationId: "auto-123", ...changes });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/comment-automations/auto-123", changes);
    });

    it("sends only the fields given", async () => {
      await tool.handler({ automationId: "auto-123", isActive: false });
      expect(JSON.stringify(mockRequest.mock.calls[0][2])).toBe('{"isActive":false}');
    });

    it("needs no keywords, and refuses an empty platformPostId, which would mean every post", () => {
      expect(tool.inputSchema.safeParse({ automationId: "a", platformPostId: "179" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ automationId: "a", platformPostId: "" }).success).toBe(false);
    });
  });

  describe("zernio_delete_automation", () => {
    const tool = automationTools.find((t) => t.name === "zernio_delete_automation")!;

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ automationId: "auto-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/comment-automations/auto-123");
    });
  });

  describe("zernio_get_automation_logs", () => {
    const tool = automationTools.find((t) => t.name === "zernio_get_automation_logs")!;

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ automationId: "auto-123", status: "failed", limit: 50, skip: 100 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/comment-automations/auto-123/logs", undefined, {
        status: "failed",
        limit: 50,
        skip: 100,
      });
    });

    it("takes a limit up to 200", () => {
      expect(tool.inputSchema.safeParse({ automationId: "a", limit: 200 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ automationId: "a", limit: 201 }).success).toBe(false);
    });
  });
});

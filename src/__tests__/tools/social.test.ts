import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { socialTools } from "../../tools/social.js";

const mockRequest = vi.mocked(zernioRequest);

describe("socialTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 33 tools", () => {
    expect(socialTools).toHaveLength(33);
  });

  it("has no duplicate tool names", () => {
    const names = socialTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  // Twitter tools
  describe("zernio_twitter_retweet", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_retweet")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/twitter/retweet", { accountId: "acc-1", tweetId: "tw-1" });
    });
  });

  describe("zernio_twitter_unretweet", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_unretweet")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/twitter/retweet", undefined, { accountId: "acc-1", tweetId: "tw-1" });
    });
  });

  describe("zernio_twitter_like", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_like")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/inbox/posts/tw-1/like", { accountId: "acc-1" });
    });
  });

  describe("zernio_twitter_bookmark", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_bookmark")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/twitter/bookmark", { accountId: "acc-1", tweetId: "tw-1" });
    });
  });

  describe("zernio_twitter_remove_bookmark", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_remove_bookmark")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/twitter/bookmark", undefined, { accountId: "acc-1", tweetId: "tw-1" });
    });
  });

  describe("zernio_twitter_follow", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_follow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", targetUserId: "user-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/twitter/follow", { accountId: "acc-1", targetUserId: "user-1" });
    });
  });

  describe("zernio_twitter_unfollow", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_unfollow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", targetUserId: "user-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/twitter/follow", undefined, { accountId: "acc-1", targetUserId: "user-1" });
    });
  });

  // Reddit tools
  describe("zernio_reddit_upvote", () => {
    const tool = socialTools.find((t) => t.name === "zernio_reddit_upvote")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", targetId: "t3_abc" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/accounts/acc-1/reddit-vote", { thingId: "t3_abc", direction: 1 });
    });
  });

  describe("zernio_reddit_submit_post", () => {
    const tool = socialTools.find((t) => t.name === "zernio_reddit_submit_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", subreddit: "test", title: "My Post", content: "Hello", url: undefined });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts", {
        content: "Hello",
        publishNow: true,
        platforms: [
          { platform: "reddit", accountId: "acc-1", platformSpecificData: { subreddit: "test", title: "My Post", url: undefined } },
        ],
      });
    });
    it("sends the title as the text of a link post without one", async () => {
      await tool.handler({ accountId: "acc-1", subreddit: "test", title: "My Link", url: "https://example.com" });
      expect(mockRequest.mock.calls[0][2]).toMatchObject({
        content: "My Link",
        platforms: [{ platformSpecificData: { url: "https://example.com" } }],
      });
    });
    it("sends the title for an empty text", async () => {
      await tool.handler({ accountId: "acc-1", subreddit: "test", title: "My Post", content: "" });
      expect(mockRequest.mock.calls[0][2]).toMatchObject({ content: "My Post" });
    });
    it("takes a title of up to 300 characters", () => {
      const takes = (length: number) =>
        tool.inputSchema.safeParse({ accountId: "acc-1", subreddit: "test", title: "x".repeat(length) }).success;
      expect([300, 301].map(takes)).toEqual([true, false]);
    });
  });

  // Sequences
  describe("zernio_list_sequences", () => {
    const tool = socialTools.find((t) => t.name === "zernio_list_sequences")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", status: "active", limit: 10, offset: 20 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/sequences", undefined, {
        profileId: "prof-1", status: "active", limit: 10, skip: 20,
      });
    });
  });

  describe("zernio_get_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_get_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/sequences/seq-1");
    });
  });

  describe("zernio_create_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_create_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const steps = [{ message: "Hi!", delayDays: 0 }, { message: "Follow up", delayDays: 1.5 }];
      await tool.handler({ name: "Welcome", profileId: "prof-1", accountId: "acc-1", platform: "instagram", steps });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/sequences", {
        name: "Welcome",
        profileId: "prof-1",
        accountId: "acc-1",
        platform: "instagram",
        steps: [
          { order: 0, delayMinutes: 0, message: { text: "Hi!" } },
          { order: 1, delayMinutes: 2160, message: { text: "Follow up" } },
        ],
      });
    });
    it("rounds a delay to whole minutes", async () => {
      const steps = [{ message: "Hi!", delayDays: 1 / 7 }];
      await tool.handler({ name: "Welcome", profileId: "prof-1", accountId: "acc-1", platform: "instagram", steps });
      expect(mockRequest.mock.calls[0][2]).toMatchObject({ steps: [{ delayMinutes: 206 }] });
    });
    it("takes no negative delay", () => {
      const takes = (delayDays: number) =>
        tool.inputSchema.safeParse({
          name: "Welcome", profileId: "prof-1", accountId: "acc-1", platform: "instagram", steps: [{ message: "Hi!", delayDays }],
        }).success;
      expect([0, -1].map(takes)).toEqual([true, false]);
    });
  });

  describe("zernio_enroll_contact_in_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_enroll_contact_in_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1", contactId: "ct-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/sequences/seq-1/enroll", { contactIds: ["ct-1"] });
    });
  });

  describe("zernio_unenroll_contact_from_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_unenroll_contact_from_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1", contactId: "ct-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/sequences/seq-1/enroll/ct-1");
    });
  });

  // Webhooks
  const apiWebhook = {
    _id: "wh-1", name: "My hook", url: "https://example.com/hook", isActive: true,
    secret: "made-up-signing-value", customHeaders: { "X-Custom": "made-up-header-value" },
  };
  const shownWebhook = {
    _id: "wh-1", name: "My hook", url: "https://example.com/hook", isActive: true,
    hasSecret: true, customHeaderNames: ["X-Custom"],
  };

  describe("zernio_list_webhooks", () => {
    const tool = socialTools.find((t) => t.name === "zernio_list_webhooks")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({} as any);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/webhooks/settings");
    });
    it("leaves out the signing secret and the header values of every webhook", async () => {
      mockRequest.mockResolvedValueOnce({ webhooks: [apiWebhook, { ...apiWebhook, _id: "wh-2" }] });
      const result = await tool.handler({} as any);
      expect(result).toEqual({ webhooks: [shownWebhook, { ...shownWebhook, _id: "wh-2" }] });
      expect(JSON.stringify(result)).not.toContain("made-up");
    });
    it("says nothing about a secret the API did not return", async () => {
      mockRequest.mockResolvedValueOnce({ webhooks: [{ _id: "wh-1", name: "My hook" }] });
      expect(await tool.handler({} as any)).toEqual({ webhooks: [{ _id: "wh-1", name: "My hook" }] });
    });
    it("keeps the other fields of the answer", async () => {
      mockRequest.mockResolvedValueOnce({ webhooks: [apiWebhook], total: 1 });
      expect(await tool.handler({} as any)).toEqual({ webhooks: [shownWebhook], total: 1 });
    });
  });

  describe("zernio_create_webhook", () => {
    const tool = socialTools.find((t) => t.name === "zernio_create_webhook")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ name: "My hook", url: "https://example.com/hook", events: ["message.received"], secret: "s3cret" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/webhooks/settings", {
        name: "My hook", url: "https://example.com/hook", events: ["message.received"], secret: "s3cret",
      });
    });
    it("leaves the signing secret and the header values out of the answer", async () => {
      mockRequest.mockResolvedValueOnce({ success: true, webhook: apiWebhook });
      const result = await tool.handler({ name: "My hook", url: "https://example.com/hook", events: ["message.received"] });
      expect(result).toEqual({ success: true, webhook: shownWebhook });
      expect(JSON.stringify(result)).not.toContain("made-up");
    });
    it("takes only an https URL", () => {
      const input = { name: "My hook", events: ["message.received"] };
      expect(tool.inputSchema.safeParse({ ...input, url: "https://example.com/hook" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...input, url: "http://example.com/hook" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ ...input, url: "http://example.com/?to=https://example.com" }).success).toBe(false);
    });
  });

  describe("zernio_delete_webhook", () => {
    const tool = socialTools.find((t) => t.name === "zernio_delete_webhook")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ webhookId: "wh-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/webhooks/settings", undefined, { webhookId: "wh-1" });
    });
    it("refuses an empty webhookId, which the client would leave out", async () => {
      await expect(tool.handler({ webhookId: "" })).rejects.toThrow("webhookId is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  // WhatsApp flows
  describe("zernio_list_whatsapp_flows", () => {
    const tool = socialTools.find((t) => t.name === "zernio_list_whatsapp_flows")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/flows", undefined, { accountId: "acc-1" });
    });
  });

  describe("zernio_get_whatsapp_flow", () => {
    const tool = socialTools.find((t) => t.name === "zernio_get_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/flows/flow-1", undefined, { accountId: "acc-1" });
    });
  });

  describe("zernio_trigger_whatsapp_flow", () => {
    const tool = socialTools.find((t) => t.name === "zernio_trigger_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", contactId: "ct-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows/flow-1/trigger", { contactId: "ct-1" });
    });
  });

  // Tags
  describe("zernio_list_contact_tags", () => {
    const tool = socialTools.find((t) => t.name === "zernio_list_contact_tags")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("returns the tags the contact list reports", async () => {
      mockRequest.mockResolvedValueOnce({ contacts: [], filters: { tags: ["lead", "vip"] } });
      expect(await tool.handler({} as any)).toEqual({ tags: ["lead", "vip"] });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts", undefined, { limit: 1 });
    });
    it("returns no tags for an answer without filters", async () => {
      mockRequest.mockResolvedValueOnce({ contacts: [] });
      expect(await tool.handler({} as any)).toEqual({ tags: [] });
    });
  });

  describe("zernio_add_contact_tag", () => {
    const tool = socialTools.find((t) => t.name === "zernio_add_contact_tag")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("writes the contact's tags back with the new one", async () => {
      mockRequest.mockResolvedValueOnce({ contact: { tags: ["lead"] } });
      await tool.handler({ contactId: "ct-1", tag: "vip" });
      expect(mockRequest.mock.calls).toEqual([
        ["GET", "/v1/contacts/ct-1"],
        ["PATCH", "/v1/contacts/ct-1", { tags: ["lead", "vip"] }],
      ]);
    });
    it("writes nothing when the contact has the tag", async () => {
      mockRequest.mockResolvedValueOnce({ contact: { tags: ["vip"] } });
      expect(await tool.handler({ contactId: "ct-1", tag: "vip" })).toEqual({ unchanged: true, tags: ["vip"] });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
    it("writes nothing when the answer holds no contact", async () => {
      await expect(tool.handler({ contactId: "ct-1", tag: "vip" })).rejects.toThrow("no contact");
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
    it("starts the list of a contact without tags", async () => {
      mockRequest.mockResolvedValueOnce({ contact: { name: "John Doe" } });
      await tool.handler({ contactId: "ct-1", tag: "vip" });
      expect(mockRequest).toHaveBeenLastCalledWith("PATCH", "/v1/contacts/ct-1", { tags: ["vip"] });
    });
  });

  describe("zernio_remove_contact_tag", () => {
    const tool = socialTools.find((t) => t.name === "zernio_remove_contact_tag")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("writes the contact's tags back without that one", async () => {
      mockRequest.mockResolvedValueOnce({ contact: { tags: ["lead", "vip"] } });
      await tool.handler({ contactId: "ct-1", tag: "vip" });
      expect(mockRequest.mock.calls).toEqual([
        ["GET", "/v1/contacts/ct-1"],
        ["PATCH", "/v1/contacts/ct-1", { tags: ["lead"] }],
      ]);
    });
    it("writes nothing when the contact does not have the tag", async () => {
      mockRequest.mockResolvedValueOnce({ contact: { tags: ["lead"] } });
      expect(await tool.handler({ contactId: "ct-1", tag: "vip" })).toEqual({ unchanged: true, tags: ["lead"] });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  // Twitter unlike
  describe("zernio_twitter_unlike", () => {
    const tool = socialTools.find((t) => t.name === "zernio_twitter_unlike")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", tweetId: "tw-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/inbox/posts/tw-1/like", undefined, { accountId: "acc-1" });
    });
  });

  // Sequence management
  describe("zernio_update_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_update_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const steps = [{ message: "Updated msg", delayDays: 1 }];
      await tool.handler({ sequenceId: "seq-1", name: "Updated", steps });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/sequences/seq-1", {
        name: "Updated", steps: [{ order: 0, delayMinutes: 1440, message: { text: "Updated msg" } }],
      });
    });
    it("leaves the steps out of a rename", async () => {
      await tool.handler({ sequenceId: "seq-1", name: "Renamed" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/sequences/seq-1", { name: "Renamed", steps: undefined });
    });
  });

  describe("zernio_delete_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_delete_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/sequences/seq-1");
    });
  });

  describe("zernio_activate_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_activate_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/sequences/seq-1/activate");
    });
  });

  describe("zernio_pause_sequence", () => {
    const tool = socialTools.find((t) => t.name === "zernio_pause_sequence")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/sequences/seq-1/pause");
    });
  });

  describe("zernio_list_sequence_enrollments", () => {
    const tool = socialTools.find((t) => t.name === "zernio_list_sequence_enrollments")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ sequenceId: "seq-1", limit: 10, offset: 0 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/sequences/seq-1/enrollments", undefined, { limit: 10, skip: 0 });
    });
  });

  // Webhook management
  describe("zernio_update_webhook", () => {
    const tool = socialTools.find((t) => t.name === "zernio_update_webhook")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ webhookId: "wh-1", url: "https://example.com/hook2", events: ["comment.received"], isActive: false });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/webhooks/settings", {
        webhookId: "wh-1", url: "https://example.com/hook2", events: ["comment.received"], isActive: false,
      });
    });
    it("leaves the signing secret and the header values out of the answer", async () => {
      mockRequest.mockResolvedValueOnce({ success: true, webhook: apiWebhook });
      const result = await tool.handler({ webhookId: "wh-1", name: "My hook" });
      expect(result).toEqual({ success: true, webhook: shownWebhook });
      expect(JSON.stringify(result)).not.toContain("made-up");
    });
    it("takes only an https URL", () => {
      expect(tool.inputSchema.safeParse({ webhookId: "wh-1", url: "https://example.com/hook" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ webhookId: "wh-1", url: "http://example.com/hook" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ webhookId: "wh-1", url: "http://example.com/?to=https://example.com" }).success).toBe(false);
    });
    it("refuses a call that names no webhook", async () => {
      await expect(tool.handler({ webhookId: "", name: "x" })).rejects.toThrow("webhookId is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
    it("sends the name and the secret", async () => {
      await tool.handler({ webhookId: "wh-1", name: "Renamed", secret: "s3cret" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/webhooks/settings", { webhookId: "wh-1", name: "Renamed", secret: "s3cret" });
    });
  });

  describe("zernio_test_webhook", () => {
    const tool = socialTools.find((t) => t.name === "zernio_test_webhook")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ webhookId: "wh-1", event: "message.received" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/webhooks/test", { webhookId: "wh-1", event: "message.received" });
    });
  });

  describe("zernio_get_webhook_logs", () => {
    const tool = socialTools.find((t) => t.name === "zernio_get_webhook_logs")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ limit: 20, offset: 40, status: "failed", webhookId: "wh-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/webhooks/logs", undefined, {
        limit: 20, skip: 40, status: "failed", webhookId: "wh-1",
      });
    });
    it("takes a limit of up to 100", () => {
      const takes = (limit: number) => tool.inputSchema.safeParse({ limit }).success;
      expect([100, 101].map(takes)).toEqual([true, false]);
    });
  });

  // Connection logs
  describe("zernio_get_connection_logs", () => {
    const tool = socialTools.find((t) => t.name === "zernio_get_connection_logs")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ limit: 50, offset: 0, since: "2024-01-01" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connections/logs", undefined, { limit: 50, offset: 0, since: "2024-01-01" });
    });
  });
});

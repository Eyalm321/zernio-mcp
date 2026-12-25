import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { adsTools } from "../../tools/ads.js";

const mockRequest = vi.mocked(zernioRequest);

describe("adsTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 19 tools", () => {
    expect(adsTools).toHaveLength(19);
  });

  it("has no duplicate tool names", () => {
    const names = adsTools.map((t: any) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  // 1. zernio_list_ad_accounts
  describe("zernio_list_ad_accounts", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_list_ad_accounts")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_list_ad_accounts");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("sends the required accountId as a query parameter", async () => {
      await tool.handler({ accountId: "acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/accounts", undefined, {
        accountId: "acc-1",
        adAccountId: undefined,
        limit: undefined,
        inScopeOnly: undefined,
        live: undefined,
      });
    });

    it("passes the optional filters", async () => {
      await tool.handler({ accountId: "acc-1", adAccountId: "act_123", limit: 5, inScopeOnly: true, live: true });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/accounts", undefined, {
        accountId: "acc-1",
        adAccountId: "act_123",
        limit: 5,
        inScopeOnly: true,
        live: true,
      });
    });

    it("schema requires accountId", () => {
      expect(tool.inputSchema.safeParse({}).success).toBe(false);
      expect(tool.inputSchema.safeParse({ accountId: "acc-1" }).success).toBe(true);
    });
  });

  // 2. zernio_get_ads_tree
  describe("zernio_get_ads_tree", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_get_ads_tree")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_ads_tree");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "ad-acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/tree", undefined, { accountId: "ad-acc-1" });
    });

    it("calls zernioRequest correctly without optional params", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/tree", undefined, { accountId: undefined });
    });
  });

  // 3. zernio_list_campaigns
  describe("zernio_list_campaigns", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_list_campaigns")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_list_campaigns");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "ad-acc-1", status: "active" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/campaigns", undefined, { accountId: "ad-acc-1", status: "active" });
    });

    it("calls zernioRequest correctly without optional params", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/campaigns", undefined, { accountId: undefined, status: undefined });
    });
  });

  // 4. zernio_create_campaign
  describe("zernio_create_campaign", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_create_campaign")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_create_campaign");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    const args = { accountId: "acc-1", adAccountId: "act_1", name: "Summer Sale", goal: "traffic" as const };

    it("sends the goal, the ad account and the budget", async () => {
      await tool.handler({ ...args, budgetAmount: 500, budgetType: "lifetime", startDate: "2026-06-01", endDate: "2026-06-30" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/campaigns", {
        ...args,
        budgetAmount: 500,
        budgetType: "lifetime",
        startDate: "2026-06-01",
        endDate: "2026-06-30",
      });
    });

    it("leaves the status out, so the campaign is created paused", async () => {
      await tool.handler(args);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/campaigns", args);
      expect(mockRequest.mock.lastCall![2]).not.toHaveProperty("status");
    });

    it("requires the ad account, and a budget above zero if one is given", () => {
      expect(tool.inputSchema.safeParse(args).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...args, adAccountId: undefined }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ ...args, budgetAmount: 0, budgetType: "daily" }).success).toBe(false);
    });

    it("takes the budget amount and type only together", async () => {
      await expect(tool.handler({ ...args, budgetAmount: 500 })).rejects.toThrow(/go together/);
      await expect(tool.handler({ ...args, budgetType: "daily" })).rejects.toThrow(/go together/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  // 5. zernio_update_campaign_status
  describe("zernio_update_campaign_status", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_update_campaign_status")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_update_campaign_status");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("names the platform", async () => {
      await tool.handler({ campaignId: "camp-1", platform: "facebook", status: "paused" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/ads/campaigns/camp-1/status", { status: "paused", platform: "facebook" });
      expect(tool.inputSchema.safeParse({ campaignId: "camp-1", status: "paused" }).success).toBe(false);
    });
  });

  // 6. zernio_list_ads
  describe("zernio_list_ads", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_list_ads")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_list_ads");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "ad-acc-1", campaignId: "camp-1", status: "active" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads", undefined, { accountId: "ad-acc-1", campaignId: "camp-1", status: "active" });
    });

    it("calls zernioRequest correctly without optional params", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads", undefined, { accountId: undefined, campaignId: undefined, status: undefined });
    });
  });

  // 7. zernio_get_ad
  describe("zernio_get_ad", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_get_ad")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_ad");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ adId: "ad-99" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/ad-99");
    });
  });

  // 8. zernio_get_ad_analytics
  describe("zernio_get_ad_analytics", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_get_ad_analytics")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_ad_analytics");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ adId: "ad-99", dateFrom: "2024-01-01", dateTo: "2024-03-31" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/ad-99/analytics", undefined, { fromDate: "2024-01-01", toDate: "2024-03-31" });
    });

    it("calls zernioRequest correctly without optional params", async () => {
      await tool.handler({ adId: "ad-99" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/ad-99/analytics", undefined, { fromDate: undefined, toDate: undefined });
    });
  });

  // 9. zernio_boost_post
  describe("zernio_boost_post", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_boost_post")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_boost_post");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    const args = {
      postId: "post-1",
      accountId: "acc-1",
      adAccountId: "act_1",
      name: "Boost",
      goal: "engagement" as const,
      budgetAmount: 50,
      budgetType: "daily" as const,
      status: "PAUSED" as const,
    };

    it("sends the budget, the status and no empty targeting", async () => {
      await tool.handler(args);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/boost", args);
    });

    it("sends the schedule, the targeting and the button", async () => {
      const more = { startDate: "2026-06-01", endDate: "2026-06-08", callToAction: "SHOP_NOW", linkUrl: "https://example.com" };
      await tool.handler({ ...args, ...more, budgetType: "lifetime", countries: ["US"], ageMin: 21 });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/boost", {
        ...args,
        ...more,
        budgetType: "lifetime",
        targeting: { countries: ["US"], ageMin: 21 },
      });
    });

    it.each([{ countries: ["US"] }, { ageMin: 21 }, { ageMax: 40 }])("sends %o as targeting on its own", async (targeting) => {
      await tool.handler({ ...args, ...targeting });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/boost", { ...args, targeting });
    });

    it("takes only the ages the API takes, and requires the ad account", () => {
      expect(tool.inputSchema.safeParse({ ...args, ageMin: 13, ageMax: 65 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...args, ageMin: 12 }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ ...args, ageMax: 66 }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ ...args, adAccountId: undefined }).success).toBe(false);
    });

    it("makes the caller say whether the ad goes live", () => {
      const { status, ...withoutStatus } = args;
      expect(status).toBe("PAUSED");
      expect(tool.inputSchema.safeParse(args).success).toBe(true);
      expect(tool.inputSchema.safeParse(withoutStatus).success).toBe(false);
    });

    it("refuses a budget of zero, and a lifetime budget without an end", async () => {
      expect(tool.inputSchema.safeParse({ ...args, budgetAmount: 0 }).success).toBe(false);
      await expect(tool.handler({ ...args, budgetType: "lifetime" })).rejects.toThrow(/endDate is required/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  // 10. zernio_sync_ads
  describe("zernio_sync_ads", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_sync_ads")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_sync_ads");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "ad-acc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/sync", undefined, { accountId: "ad-acc-1" });
    });
  });

  // 11. zernio_list_audiences
  describe("zernio_list_audiences", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_list_audiences")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_list_audiences");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("sends the connection and the ad account, both required", async () => {
      await tool.handler({ accountId: "acc-1", adAccountId: "act_1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/audiences", undefined, { accountId: "acc-1", adAccountId: "act_1" });
      expect(tool.inputSchema.safeParse({ accountId: "acc-1" }).success).toBe(false);
    });
  });

  // 12. zernio_create_audience
  describe("zernio_create_audience", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_create_audience")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_create_audience");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it.each([
      { type: "customer_list", description: "Buyers", customerFileSource: "USER_PROVIDED_ONLY" },
      { type: "website", pixelId: "px-1", urlContains: "/shop", retentionDays: 30 },
      { type: "lookalike", sourceAudienceId: "aud-1", country: "US", ratio: 0.01 },
      { type: "meta_engagement", engagementSource: "page", sourceId: "page-1", retentionDays: 90 },
    ] as const)("sends the fields of a $type audience", async (fields) => {
      const args = { accountId: "acc-1", adAccountId: "act_1", name: "Audience", ...fields };
      expect(tool.inputSchema.parse(args)).toEqual(args);
      await tool.handler(args);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/audiences", args);
    });

    it("offers the four types whose fields it takes", () => {
      expect(tool.inputSchema.shape.type.options).toEqual(["customer_list", "website", "lookalike", "meta_engagement"]);
    });

    it("requires the ad account and a known type", () => {
      expect(tool.inputSchema.safeParse({ accountId: "acc-1", name: "A", type: "website" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ accountId: "acc-1", adAccountId: "act_1", name: "A", type: "custom" }).success).toBe(false);
    });
  });

  // 13. zernio_get_ad_interests
  describe("zernio_get_ad_interests", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_get_ad_interests")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_ad_interests");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("sends the search text as q, with the connection", async () => {
      await tool.handler({ accountId: "acc-1", query: "fitness" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/interests", undefined, { accountId: "acc-1", q: "fitness" });
    });
  });

  // 14. zernio_create_ad
  describe("zernio_create_ad", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_create_ad")!;

    it("asks for the status, since the API goes live without it", () => {
      const input = { accountId: "a", adAccountId: "ad", name: "n", goal: "traffic", budgetAmount: 5, budgetType: "daily" };
      expect(tool.inputSchema.safeParse({ ...input, status: "PAUSED" }).success).toBe(true);
      expect(tool.inputSchema.safeParse(input).success).toBe(false);
    });

    it("refuses input the API refuses", () => {
      const input = { accountId: "a", adAccountId: "ad", name: "n", goal: "traffic", budgetAmount: 5, budgetType: "daily", status: "PAUSED" };
      expect(tool.inputSchema.safeParse({ ...input, ageMin: 13, ageMax: 65, interests: [{ id: "1", name: "Fitness" }] }).success).toBe(true);
      for (const wrong of [{ adAccountId: undefined }, { budgetAmount: 0 }, { ageMin: 12 }, { ageMax: 66 }, { interests: ["Fitness"] }]) {
        expect(tool.inputSchema.safeParse({ ...input, ...wrong }).success, JSON.stringify(wrong)).toBe(false);
      }
    });

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({
        accountId: "acc-1",
        adAccountId: "ad-acc-1",
        name: "My Ad",
        goal: "traffic",
        budgetAmount: 100,
        budgetType: "daily",
        status: "PAUSED",
        currency: "USD",
        headline: "Buy Now",
        body: "Great deal",
        callToAction: "SHOP_NOW",
        linkUrl: "https://example.com",
        imageUrl: "https://example.com/img.jpg",
        countries: ["US", "CA"],
        ageMin: 18,
        ageMax: 65,
        interests: [{ id: "int-1", name: "Fitness" }],
        endDate: "2024-12-31",
        audienceId: "aud-1",
      });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/create", {
        accountId: "acc-1",
        adAccountId: "ad-acc-1",
        name: "My Ad",
        goal: "traffic",
        budgetAmount: 100,
        budgetType: "daily",
        status: "PAUSED",
        currency: "USD",
        headline: "Buy Now",
        body: "Great deal",
        callToAction: "SHOP_NOW",
        linkUrl: "https://example.com",
        imageUrl: "https://example.com/img.jpg",
        countries: ["US", "CA"],
        ageMin: 18,
        ageMax: 65,
        interests: [{ id: "int-1", name: "Fitness" }],
        endDate: "2024-12-31",
        audienceId: "aud-1",
      });
    });
  });

  // 15. zernio_get_audience
  describe("zernio_get_audience", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_get_audience")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ audienceId: "aud-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/ads/audiences/aud-123");
    });
  });

  // 16. zernio_delete_audience
  describe("zernio_delete_audience", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_delete_audience")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ audienceId: "aud-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/ads/audiences/aud-123");
    });
  });

  // 17. zernio_add_audience_users
  describe("zernio_add_audience_users", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_add_audience_users")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const users = [{ email: "a@b.com" }, { email: "c@d.com" }];
      await tool.handler({ audienceId: "aud-123", users });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/ads/audiences/aud-123/users", { users });
    });
  });

  // 18. zernio_update_ad
  describe("zernio_update_ad", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_update_ad")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("sends the budget as an object", async () => {
      await tool.handler({ adId: "ad-99", status: "paused", budgetAmount: 200, budgetType: "daily", name: "Updated Ad" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/ads/ad-99", { status: "paused", budget: { amount: 200, type: "daily" }, name: "Updated Ad" });
    });

    it("refuses a budget of zero", () => {
      expect(tool.inputSchema.safeParse({ adId: "ad-99", budgetAmount: 1 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ adId: "ad-99", budgetAmount: 0 }).success).toBe(false);
    });

    it("leaves the budget alone when none is given", async () => {
      await tool.handler({ adId: "ad-99", status: "active" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/ads/ad-99", { status: "active" });
      await expect(tool.handler({ adId: "ad-99", budgetType: "daily" })).rejects.toThrow(/needs a budgetAmount/);
    });
  });

  // 19. zernio_delete_ad
  describe("zernio_delete_ad", () => {
    const tool = adsTools.find((t: any) => t.name === "zernio_delete_ad")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ adId: "ad-99" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/ads/ad-99");
    });
  });
});

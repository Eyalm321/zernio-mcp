import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

export const adsTools = [
  {
    name: "zernio_list_ad_accounts",
    description: "List the ad accounts (Meta, Google, TikTok, LinkedIn, X, Reddit, Pinterest) reachable through one connected Zernio account, with their IDs and status.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID of the ads connection (from zernio_list_accounts)"),
      adAccountId: z.string().optional().describe("Return only this platform ad account (e.g. act_123 for Meta)"),
      limit: z.number().int().min(1).max(1000).optional().describe("Maximum number of ad accounts to return"),
      inScopeOnly: z.boolean().optional().describe("true: only ad accounts this connection accepts as adAccountId on the other ads tools"),
      live: z.boolean().optional().describe("true: list live from the platform instead of Zernio's stored catalog"),
    }),
    handler: async (args: { accountId: string; adAccountId?: string; limit?: number; inScopeOnly?: boolean; live?: boolean }) => {
      return zernioRequest("GET", "/v1/ads/accounts", undefined, {
        accountId: args.accountId,
        adAccountId: args.adAccountId,
        limit: args.limit,
        inScopeOnly: args.inScopeOnly,
        live: args.live,
      });
    },
  },
  {
    name: "zernio_get_ads_tree",
    description: "Get the full hierarchy of ad accounts, campaigns, and ads in a single call.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by ad account ID"),
    }),
    handler: async (args: { accountId?: string }) => {
      return zernioRequest("GET", "/v1/ads/tree", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_list_campaigns",
    description: "List all ad campaigns with their status, budget, objective, and performance summary.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by ad account ID"),
      status: z.string().optional().describe("Filter by status: active, paused, completed"),
    }),
    handler: async (args: { accountId?: string; status?: string }) => {
      return zernioRequest("GET", "/v1/ads/campaigns", undefined, { accountId: args.accountId, status: args.status });
    },
  },
  {
    name: "zernio_create_campaign",
    description: "Create a new ad campaign with a specified objective, budget, and schedule.",
    inputSchema: z.object({
      accountId: z.string().describe("The ad account ID"),
      name: z.string().describe("Campaign name"),
      objective: z.string().describe("Campaign objective: awareness, traffic, engagement, leads, sales, etc."),
      budget: z.number().describe("Budget amount"),
      budgetType: z.enum(["daily", "lifetime"]).describe("Whether the budget is daily or lifetime"),
      startDate: z.string().optional().describe("Start date (ISO format)"),
      endDate: z.string().optional().describe("End date (ISO format)"),
    }),
    handler: async (args: { accountId: string; name: string; objective: string; budget: number; budgetType: "daily" | "lifetime"; startDate?: string; endDate?: string }) => {
      return zernioRequest("POST", "/v1/ads/campaigns", { accountId: args.accountId, name: args.name, objective: args.objective, budget: args.budget, budgetType: args.budgetType, startDate: args.startDate, endDate: args.endDate });
    },
  },
  {
    name: "zernio_update_campaign_status",
    description: "Pause or activate an ad campaign.",
    inputSchema: z.object({
      campaignId: z.string().describe("The campaign ID"),
      status: z.enum(["active", "paused"]).describe("New status for the campaign"),
    }),
    handler: async (args: { campaignId: string; status: "active" | "paused" }) => {
      return zernioRequest("PUT", apiPath`/v1/ads/campaigns/${args.campaignId}/status`, { status: args.status });
    },
  },
  {
    name: "zernio_list_ads",
    description: "List all ads across campaigns with their status, creative, and performance metrics.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by ad account ID"),
      campaignId: z.string().optional().describe("Filter by campaign ID"),
      status: z.string().optional().describe("Filter by status"),
    }),
    handler: async (args: { accountId?: string; campaignId?: string; status?: string }) => {
      return zernioRequest("GET", "/v1/ads", undefined, { accountId: args.accountId, campaignId: args.campaignId, status: args.status });
    },
  },
  {
    name: "zernio_get_ad",
    description: "Get details for a specific ad including creative, targeting, budget, and status.",
    inputSchema: z.object({
      adId: z.string().describe("The ad ID"),
    }),
    handler: async (args: { adId: string }) => {
      return zernioRequest("GET", apiPath`/v1/ads/${args.adId}`);
    },
  },
  {
    name: "zernio_get_ad_analytics",
    description: "Get performance analytics for a specific ad — impressions, clicks, CTR, spend, conversions, and ROAS.",
    inputSchema: z.object({
      adId: z.string().describe("The ad ID"),
      dateFrom: z.string().optional().describe("Start date (ISO format)"),
      dateTo: z.string().optional().describe("End date (ISO format)"),
    }),
    handler: async (args: { adId: string; dateFrom?: string; dateTo?: string }) => {
      return zernioRequest("GET", apiPath`/v1/ads/${args.adId}/analytics`, undefined, { dateFrom: args.dateFrom, dateTo: args.dateTo });
    },
  },
  {
    name: "zernio_boost_post",
    description: "Boost an existing social media post as a paid ad with a budget and target audience.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to boost"),
      accountId: z.string().describe("The ad account ID to charge"),
      budget: z.number().describe("Total budget for the boost"),
      duration: z.number().describe("Duration of the boost in days"),
      audienceId: z.string().optional().describe("Custom audience ID to target"),
    }),
    handler: async (args: { postId: string; accountId: string; budget: number; duration: number; audienceId?: string }) => {
      return zernioRequest("POST", "/v1/ads/boost", { postId: args.postId, accountId: args.accountId, budget: args.budget, duration: args.duration, audienceId: args.audienceId });
    },
  },
  {
    name: "zernio_sync_ads",
    description: "Sync ads data from the connected platform to refresh campaign and ad status.",
    inputSchema: z.object({
      accountId: z.string().describe("The ad account ID to sync"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/ads/sync", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_list_audiences",
    description: "List all custom audiences available for ad targeting.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by ad account ID"),
    }),
    handler: async (args: { accountId?: string }) => {
      return zernioRequest("GET", "/v1/ads/audiences", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_create_audience",
    description: "Create a custom audience for ad targeting.",
    inputSchema: z.object({
      accountId: z.string().describe("The ad account ID"),
      name: z.string().describe("Audience name"),
      type: z.string().describe("Audience type: custom, lookalike, engagement, etc."),
      description: z.string().optional().describe("Description of the audience"),
    }),
    handler: async (args: { accountId: string; name: string; type: string; description?: string }) => {
      return zernioRequest("POST", "/v1/ads/audiences", { accountId: args.accountId, name: args.name, type: args.type, description: args.description });
    },
  },
  {
    name: "zernio_get_ad_interests",
    description: "Browse available interest targeting options for ads (hobbies, demographics, behaviors).",
    inputSchema: z.object({
      query: z.string().optional().describe("Search query to filter interests"),
    }),
    handler: async (args: { query?: string }) => {
      return zernioRequest("GET", "/v1/ads/interests", undefined, { query: args.query });
    },
  },
  {
    name: "zernio_create_ad",
    description: "Create a new ad with targeting, budget, and creative details.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID"),
      adAccountId: z.string().describe("The ad account ID to create the ad under"),
      name: z.string().describe("Ad name"),
      goal: z.enum(["engagement", "traffic", "awareness", "video_views"]).describe("Ad goal/objective"),
      budgetAmount: z.number().describe("Budget amount for the ad"),
      budgetType: z.enum(["daily", "lifetime"]).describe("Whether the budget is daily or lifetime"),
      currency: z.string().optional().describe("Currency code (e.g. USD, EUR)"),
      headline: z.string().optional().describe("Ad headline text"),
      body: z.string().optional().describe("Ad body/description text"),
      callToAction: z.string().optional().describe("Call to action button text"),
      linkUrl: z.string().optional().describe("Destination URL for the ad"),
      imageUrl: z.string().optional().describe("Image URL for the ad creative"),
      countries: z.array(z.string()).optional().describe("Target countries (ISO codes)"),
      ageMin: z.number().optional().describe("Minimum target age"),
      ageMax: z.number().optional().describe("Maximum target age"),
      interests: z.array(z.string()).optional().describe("Interest targeting IDs"),
      endDate: z.string().optional().describe("End date (ISO format)"),
      audienceId: z.string().optional().describe("Custom audience ID to target"),
    }),
    handler: async (args: { accountId: string; adAccountId: string; name: string; goal: string; budgetAmount: number; budgetType: string; currency?: string; headline?: string; body?: string; callToAction?: string; linkUrl?: string; imageUrl?: string; countries?: string[]; ageMin?: number; ageMax?: number; interests?: string[]; endDate?: string; audienceId?: string }) => {
      return zernioRequest("POST", "/v1/ads/create", {
        accountId: args.accountId,
        adAccountId: args.adAccountId,
        name: args.name,
        goal: args.goal,
        budgetAmount: args.budgetAmount,
        budgetType: args.budgetType,
        currency: args.currency,
        headline: args.headline,
        body: args.body,
        callToAction: args.callToAction,
        linkUrl: args.linkUrl,
        imageUrl: args.imageUrl,
        countries: args.countries,
        ageMin: args.ageMin,
        ageMax: args.ageMax,
        interests: args.interests,
        endDate: args.endDate,
        audienceId: args.audienceId,
      });
    },
  },
  {
    name: "zernio_get_audience",
    description: "Get details for a specific custom audience.",
    inputSchema: z.object({
      audienceId: z.string().describe("The audience ID"),
    }),
    handler: async (args: { audienceId: string }) => {
      return zernioRequest("GET", apiPath`/v1/ads/audiences/${args.audienceId}`);
    },
  },
  {
    name: "zernio_delete_audience",
    description: "Delete a custom audience.",
    inputSchema: z.object({
      audienceId: z.string().describe("The audience ID to delete"),
    }),
    handler: async (args: { audienceId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/ads/audiences/${args.audienceId}`);
    },
  },
  {
    name: "zernio_add_audience_users",
    description: "Add users to a custom audience for ad targeting.",
    inputSchema: z.object({
      audienceId: z.string().describe("The audience ID"),
      users: z.array(z.any()).describe("Array of users to add to the audience"),
    }),
    handler: async (args: { audienceId: string; users: any[] }) => {
      return zernioRequest("POST", apiPath`/v1/ads/audiences/${args.audienceId}/users`, { users: args.users });
    },
  },
  {
    name: "zernio_update_ad",
    description: "Update an existing ad's status, budget, or name.",
    inputSchema: z.object({
      adId: z.string().describe("The ad ID to update"),
      status: z.string().optional().describe("New status for the ad"),
      budget: z.number().optional().describe("New budget amount"),
      name: z.string().optional().describe("New ad name"),
    }),
    handler: async (args: { adId: string; status?: string; budget?: number; name?: string }) => {
      return zernioRequest("PUT", apiPath`/v1/ads/${args.adId}`, { status: args.status, budget: args.budget, name: args.name });
    },
  },
  {
    name: "zernio_delete_ad",
    description: "Delete an ad.",
    inputSchema: z.object({
      adId: z.string().describe("The ad ID to delete"),
    }),
    handler: async (args: { adId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/ads/${args.adId}`);
    },
  },
];

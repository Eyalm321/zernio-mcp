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
    description: "Create an empty ad campaign, without ad sets or ads. It is created paused and spends nothing until it has ads and is resumed with zernio_update_campaign_status. Not for Amazon and Apple Ads: they need settings this tool does not take.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID of the ads connection (from zernio_list_accounts)"),
      adAccountId: z.string().describe("The platform ad account ID (from zernio_list_ad_accounts, e.g. act_123 for Meta)"),
      name: z.string().describe("Campaign name"),
      goal: z.enum(["engagement", "traffic", "awareness", "video_views", "lead_generation", "lead_conversion", "job_applicants", "conversions", "app_promotion", "catalog_sales", "page_likes", "page_visits"]).describe("Campaign goal. Which ones work depends on the platform"),
      budgetAmount: z.number().positive().optional().describe("Campaign budget in whole currency units (50 = $50.00), not cents. Google, X and OpenAI require one, LinkedIn rejects one; on Meta, leave it out to give each ad set its own"),
      budgetType: z.enum(["daily", "lifetime"]).optional().describe("Whether the budget is per day or in total. Required with budgetAmount; Google takes only daily"),
      startDate: z.string().optional().describe("Start (ISO 8601). Reddit, AppLovin and Snapchat only, and only with a budget"),
      endDate: z.string().optional().describe("End (ISO 8601). Same platforms as startDate"),
    }),
    handler: async (args: { accountId: string; adAccountId: string; name: string; goal: string; budgetAmount?: number; budgetType?: "daily" | "lifetime"; startDate?: string; endDate?: string }) => {
      if ((args.budgetAmount === undefined) !== (args.budgetType === undefined)) throw new Error("budgetAmount and budgetType go together: send both or neither.");
      return zernioRequest("POST", "/v1/ads/campaigns", {
        accountId: args.accountId,
        adAccountId: args.adAccountId,
        name: args.name,
        goal: args.goal,
        budgetAmount: args.budgetAmount,
        budgetType: args.budgetType,
        startDate: args.startDate,
        endDate: args.endDate,
      });
    },
  },
  {
    name: "zernio_update_campaign_status",
    description: "Pause or activate an ad campaign. Activating one lets its active ads deliver and spend.",
    inputSchema: z.object({
      campaignId: z.string().describe("The platform campaign ID"),
      platform: z.enum(["facebook", "instagram", "tiktok", "linkedin", "pinterest", "google", "twitter", "openai", "reddit", "microsoft", "amazon", "tradedesk", "snapchat", "apple"]).describe("The platform the campaign runs on"),
      status: z.enum(["active", "paused"]).describe("New status for the campaign"),
    }),
    handler: async (args: { campaignId: string; platform: string; status: "active" | "paused" }) => {
      return zernioRequest("PUT", apiPath`/v1/ads/campaigns/${args.campaignId}/status`, { status: args.status, platform: args.platform });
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
      dateFrom: z.string().optional().describe("First day, YYYY-MM-DD"),
      dateTo: z.string().optional().describe("Last day, YYYY-MM-DD"),
    }),
    handler: async (args: { adId: string; dateFrom?: string; dateTo?: string }) => {
      return zernioRequest("GET", apiPath`/v1/ads/${args.adId}/analytics`, undefined, { fromDate: args.dateFrom, toDate: args.dateTo });
    },
  },
  {
    name: "zernio_boost_post",
    description: "Turn a published post into a paid ad, with a new campaign around it. SPENDS MONEY: with status ACTIVE it goes live at once, and a daily budget without endDate runs until it is paused. With PAUSED the campaign waits for zernio_update_campaign_status.",
    inputSchema: z.object({
      postId: z.string().describe("The Zernio post ID, or the platform's own post ID"),
      accountId: z.string().describe("The Zernio account ID the post was published from (for Reddit, the Reddit Ads connection)"),
      adAccountId: z.string().describe("The platform ad account that pays (from zernio_list_ad_accounts, e.g. act_123 for Meta)"),
      name: z.string().describe("Name of the ad; the campaign is named after it"),
      goal: z.enum(["engagement", "traffic", "awareness", "video_views"]).describe("What the ad is optimized for"),
      budgetAmount: z.number().positive().describe("Budget in whole currency units (50 = $50.00), not cents, per day or in total as budgetType says"),
      budgetType: z.enum(["daily", "lifetime"]).describe("daily: budgetAmount is spent per day. lifetime: it is the total, and endDate is required"),
      status: z.enum(["ACTIVE", "PAUSED"]).describe("ACTIVE publishes the ad and starts spending. PAUSED creates it on hold"),
      startDate: z.string().optional().describe("Start (ISO 8601). Left out, the ad starts as soon as it is active"),
      endDate: z.string().optional().describe("End (ISO 8601). Required for a lifetime budget"),
      countries: z.array(z.string()).optional().describe("Target countries (ISO codes). Required for TikTok"),
      ageMin: z.number().int().min(13).max(65).optional().describe("Minimum target age, 13 to 65"),
      ageMax: z.number().int().min(13).max(65).optional().describe("Maximum target age, 13 to 65"),
      callToAction: z.string().optional().describe("Button of the ad, e.g. LEARN_MORE or SHOP_NOW. Needs linkUrl, except for the message buttons"),
      linkUrl: z.string().optional().describe("Where the button leads"),
    }),
    handler: async (args: { postId: string; accountId: string; adAccountId: string; name: string; goal: string; budgetAmount: number; budgetType: "daily" | "lifetime"; status: "ACTIVE" | "PAUSED"; startDate?: string; endDate?: string; countries?: string[]; ageMin?: number; ageMax?: number; callToAction?: string; linkUrl?: string }) => {
      if (args.budgetType === "lifetime" && !args.endDate) throw new Error("endDate is required for a lifetime budget.");
      const targeted = args.countries !== undefined || args.ageMin !== undefined || args.ageMax !== undefined;
      return zernioRequest("POST", "/v1/ads/boost", {
        postId: args.postId,
        accountId: args.accountId,
        adAccountId: args.adAccountId,
        name: args.name,
        goal: args.goal,
        budgetAmount: args.budgetAmount,
        budgetType: args.budgetType,
        status: args.status,
        startDate: args.startDate,
        endDate: args.endDate,
        targeting: targeted ? { countries: args.countries, ageMin: args.ageMin, ageMax: args.ageMax } : undefined,
        callToAction: args.callToAction,
        linkUrl: args.linkUrl,
      });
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
    description: "List the custom audiences of an ad account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID of the ads connection (from zernio_list_accounts)"),
      adAccountId: z.string().describe("The platform ad account ID (from zernio_list_ad_accounts)"),
    }),
    handler: async (args: { accountId: string; adAccountId: string }) => {
      return zernioRequest("GET", "/v1/ads/audiences", undefined, { accountId: args.accountId, adAccountId: args.adAccountId });
    },
  },
  {
    name: "zernio_create_audience",
    description: "Create a custom audience for ad targeting: a customer list (add people with zernio_add_audience_users), website visitors, a lookalike of another audience, or people who engaged on Meta.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID of the ads connection (from zernio_list_accounts)"),
      adAccountId: z.string().describe("The platform ad account ID (from zernio_list_ad_accounts, with act_ for Meta)"),
      name: z.string().describe("Audience name"),
      type: z.enum(["customer_list", "website", "lookalike", "meta_engagement"]).describe("Audience type"),
      description: z.string().optional().describe("Description of the audience"),
      customerFileSource: z.string().optional().describe("customer_list: where the data comes from (GDPR declaration)"),
      pixelId: z.string().optional().describe("website: the pixel or tag ID. Required except on Google"),
      urlContains: z.string().optional().describe("website: only visitors of URLs containing this (Meta, TikTok, Google)"),
      retentionDays: z.number().int().optional().describe("How many days people stay in. Required for website and meta_engagement"),
      sourceAudienceId: z.string().optional().describe("lookalike: the audience to resemble. Required"),
      country: z.string().optional().describe("lookalike: 2-letter country code. Required"),
      ratio: z.number().optional().describe("lookalike on Meta (0.01-0.20) and Pinterest (0.01-0.10): share of the country's people"),
      size: z.enum(["narrow", "balanced", "broad"]).optional().describe("lookalike on TikTok and Google: how broad"),
      engagementSource: z.enum(["page", "instagram", "video"]).optional().describe("meta_engagement: what people engaged with. Required"),
      sourceId: z.string().optional().describe("meta_engagement: the Page, Instagram account or video ID. Required"),
      event: z.string().optional().describe("The event to match, if not the default: for meta_engagement, and for website on TikTok, Pinterest and Reddit (Meta and Microsoft refuse it there)"),
    }),
    handler: async (args: { accountId: string; adAccountId: string; name: string; type: string; description?: string; customerFileSource?: string; pixelId?: string; urlContains?: string; retentionDays?: number; sourceAudienceId?: string; country?: string; ratio?: number; size?: string; engagementSource?: string; sourceId?: string; event?: string }) => {
      return zernioRequest("POST", "/v1/ads/audiences", { ...args });
    },
  },
  {
    name: "zernio_get_ad_interests",
    description: "Search the interests ads can target. Returns the ID and name that zernio_create_ad takes.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID of the ads connection (from zernio_list_accounts)"),
      query: z.string().describe("What to search for, e.g. fitness"),
    }),
    handler: async (args: { accountId: string; query: string }) => {
      return zernioRequest("GET", "/v1/ads/interests", undefined, { accountId: args.accountId, q: args.query });
    },
  },
  {
    name: "zernio_create_ad",
    description: "Create a new ad with targeting, budget, and creative details. SPENDS MONEY: with status ACTIVE it goes live at once.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID"),
      adAccountId: z.string().describe("The ad account ID to create the ad under"),
      name: z.string().describe("Ad name"),
      goal: z.enum(["engagement", "traffic", "awareness", "video_views"]).describe("Ad goal/objective"),
      budgetAmount: z.number().positive().describe("Budget in whole currency units (50 = $50.00), not cents"),
      budgetType: z.enum(["daily", "lifetime"]).describe("Whether the budget is daily or lifetime"),
      status: z.enum(["ACTIVE", "PAUSED"]).describe("ACTIVE publishes the ad and starts spending. PAUSED creates it on hold"),
      currency: z.string().optional().describe("Currency code (e.g. USD, EUR)"),
      headline: z.string().optional().describe("Ad headline text"),
      body: z.string().optional().describe("Ad body/description text"),
      callToAction: z.string().optional().describe("Call to action button text"),
      linkUrl: z.string().optional().describe("Destination URL for the ad"),
      imageUrl: z.string().optional().describe("Image URL for the ad creative"),
      countries: z.array(z.string()).optional().describe("Target countries (ISO codes)"),
      ageMin: z.number().int().min(13).max(65).optional().describe("Minimum target age, 13 to 65"),
      ageMax: z.number().int().min(13).max(65).optional().describe("Maximum target age, 13 to 65"),
      interests: z.array(z.object({ id: z.string(), name: z.string() })).optional().describe("Interests to target, from zernio_get_ad_interests"),
      endDate: z.string().optional().describe("End date (ISO format)"),
      audienceId: z.string().optional().describe("Custom audience ID to target"),
    }),
    handler: async (args: { accountId: string; adAccountId: string; name: string; goal: string; budgetAmount: number; budgetType: string; status: "ACTIVE" | "PAUSED"; currency?: string; headline?: string; body?: string; callToAction?: string; linkUrl?: string; imageUrl?: string; countries?: string[]; ageMin?: number; ageMax?: number; interests?: { id: string; name: string }[]; endDate?: string; audienceId?: string }) => {
      return zernioRequest("POST", "/v1/ads/create", {
        accountId: args.accountId,
        adAccountId: args.adAccountId,
        name: args.name,
        goal: args.goal,
        budgetAmount: args.budgetAmount,
        budgetType: args.budgetType,
        status: args.status,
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
      status: z.enum(["active", "paused"]).optional().describe("New status for the ad"),
      budgetAmount: z.number().positive().optional().describe("New budget in whole currency units (50 = $50.00), not cents"),
      budgetType: z.enum(["daily", "lifetime"]).optional().describe("Whether budgetAmount is per day or in total"),
      name: z.string().optional().describe("New ad name (Meta, TikTok and Reddit only)"),
    }),
    handler: async (args: { adId: string; status?: "active" | "paused"; budgetAmount?: number; budgetType?: "daily" | "lifetime"; name?: string }) => {
      if (args.budgetType && args.budgetAmount === undefined) throw new Error("budgetType needs a budgetAmount.");
      return zernioRequest("PUT", apiPath`/v1/ads/${args.adId}`, {
        status: args.status,
        budget: args.budgetAmount === undefined ? undefined : { amount: args.budgetAmount, type: args.budgetType },
        name: args.name,
      });
    },
  },
  {
    name: "zernio_delete_ad",
    description: "Delete an ad on its platform; Zernio keeps its history. On Meta, LinkedIn and X this also deletes the levels above it (ad set, campaign) that it leaves empty, if Zernio created them. OpenAI, Reddit and Amazon ads are archived instead, on OpenAI and Amazon for good.",
    inputSchema: z.object({
      adId: z.string().describe("The ad ID to delete"),
    }),
    handler: async (args: { adId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/ads/${args.adId}`);
    },
  },
];

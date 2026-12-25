import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

const timeOfDay = z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, "HH:MM, 24-hour");
const weekDay = z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]);
const calendarDate = z.object({ year: z.number().int(), month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31) });
const hoursPeriod = z.object({ openDay: weekDay, openTime: timeOfDay, closeDay: weekDay, closeTime: timeOfDay });
const specialHourPeriod = z.object({
  startDate: calendarDate,
  endDate: calendarDate.optional(),
  openTime: timeOfDay.optional(),
  closeTime: timeOfDay.optional(),
  closed: z.boolean().optional(),
});

const gmbAttribute = z.object({
  name: z.string().min(1),
  valueType: z.enum(["ATTRIBUTE_VALUE_TYPE_UNSPECIFIED", "BOOL", "ENUM", "URL", "REPEATED_ENUM"]).optional(),
  values: z.array(z.unknown()).optional(),
  repeatedEnumValue: z.object({ setValues: z.array(z.string()).optional(), unsetValues: z.array(z.string()).optional() }).optional(),
  uriValues: z.array(z.object({ uri: z.string() })).optional(),
});

/** Google's TimeOfDay for an "HH:MM" string: {hours, minutes}, minutes left out when 0 ("24:00" -> {hours: 24}). */
export function toTimeOfDay(hhmm: string): { hours: number; minutes?: number } {
  const [h, m] = hhmm.split(":").map(Number);
  return m ? { hours: h, minutes: m } : { hours: h };
}

/** The tool takes times as HH:MM; Google's locations.patch takes TimeOfDay objects and refuses strings. */
function withTimeOfDay<T extends { openTime?: string; closeTime?: string }>(p: T) {
  return {
    ...p,
    ...(p.openTime !== undefined && { openTime: toTimeOfDay(p.openTime) }),
    ...(p.closeTime !== undefined && { closeTime: toTimeOfDay(p.closeTime) }),
  };
}

type GmbLocationDetailsArgs = {
  accountId: string;
  locationId?: string;
  title?: string;
  description?: string;
  websiteUri?: string;
  phoneNumbers?: { primaryPhone?: string; additionalPhones?: string[] };
  regularHours?: { periods: z.infer<typeof hoursPeriod>[] };
  specialHours?: { specialHourPeriods: z.infer<typeof specialHourPeriod>[] };
  storefrontAddress?: Record<string, unknown>;
  categories?: Record<string, unknown>;
  updateMask?: string;
};

// Google locations.patch fields this tool can set, in updateMask order.
const GMB_LOCATION_FIELDS = ["title", "description", "websiteUri", "phoneNumbers", "regularHours", "specialHours", "storefrontAddress", "categories"] as const;

export const accountTools = [
  {
    name: "zernio_list_accounts",
    description: "List all connected social media accounts in Zernio with their platform, username, follower count, and account ID.",
    inputSchema: z.object({
      platform: z.string().optional().describe("Filter by platform: facebook, instagram, tiktok, twitter, youtube, googlebusiness, linkedin, etc."),
    }),
    handler: async (args: { platform?: string }) => {
      return zernioRequest("GET", "/v1/accounts", undefined, { platform: args.platform });
    },
  },
  {
    name: "zernio_get_follower_stats",
    description: "Get follower count and basic stats for a specific connected account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", `/v1/accounts/follower-stats`, undefined, { accountIds: args.accountId });
    },
  },
  {
    name: "zernio_get_account_health",
    description: "Check the health/connection status of a social account -- whether its auth token is still valid and connected.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Specific account ID to check (omit to check all accounts)"),
    }),
    handler: async (args: { accountId?: string }) => {
      return zernioRequest("GET", args.accountId ? apiPath`/v1/accounts/${args.accountId}/health` : "/v1/accounts/health");
    },
  },
  {
    name: "zernio_get_linkedin_mentions",
    description: "Turn a LinkedIn profile or company URL into the @[Name](urn) markup that mentions it in a post. It does not list mentions of your page.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio LinkedIn account ID"),
      url: z.string().describe("LinkedIn profile URL, company URL, or vanity name"),
    }),
    handler: async (args: { accountId: string; url: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/linkedin-mentions`, undefined, { url: args.url });
    },
  },
  {
    name: "zernio_get_facebook_page",
    description: "Get the Facebook Page details linked to a connected Facebook account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Facebook account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/facebook-page`);
    },
  },
  {
    name: "zernio_get_linkedin_organizations",
    description: "Get LinkedIn organization pages linked to a connected LinkedIn account (for posting as a company page).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio LinkedIn account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/linkedin-organizations`);
    },
  },
  {
    name: "zernio_get_reddit_flairs",
    description: "Get available post flairs for a subreddit -- required for posting to subreddits that mandate flairs.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Reddit account ID"),
      subreddit: z.string().describe("The subreddit name (without r/)"),
    }),
    handler: async (args: { accountId: string; subreddit: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/reddit-flairs`, undefined, { subreddit: args.subreddit });
    },
  },
  {
    name: "zernio_get_gmb_locations",
    description: "Get Google My Business locations linked to a connected Google Business account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-locations`);
    },
  },
  {
    name: "zernio_get_pinterest_boards",
    description: "Get Pinterest boards for a connected Pinterest account -- needed for pinning posts to specific boards.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Pinterest account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/pinterest-boards`);
    },
  },
  {
    name: "zernio_get_youtube_playlists",
    description: "Get YouTube playlists for a connected YouTube account -- needed for uploading videos to specific playlists.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio YouTube account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/youtube-playlists`);
    },
  },
  {
    name: "zernio_get_tiktok_creator_info",
    description: "Get TikTok creator info for a connected TikTok account -- includes privacy settings and post limits.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio TikTok account ID"),
      mediaType: z.enum(["video", "photo"]).optional().describe("The kind of post to get the interaction settings for"),
    }),
    handler: async (args: { accountId: string; mediaType?: "video" | "photo" }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/tiktok/creator-info`, undefined, { mediaType: args.mediaType });
    },
  },
  {
    name: "zernio_get_messenger_menu",
    description: "Get the Facebook Messenger persistent menu configured for a connected Facebook account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Facebook account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/messenger-menu`);
    },
  },
  {
    name: "zernio_set_messenger_menu",
    description:
      "Set the persistent menu of a Facebook Messenger or Instagram account -- the quick-action buttons shown in the chat. It replaces the whole menu, for every language. " +
      "On Facebook the page needs a Get Started button first; without one the API answers 409.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Facebook or Instagram account ID"),
      menuItems: z.array(z.object({
        title: z.string().describe("Menu item label"),
        payload: z.string().describe("Postback payload sent when user taps this item"),
      })).min(1).max(3).describe("Menu items to show, at most 3"),
    }),
    handler: async (args: { accountId: string; menuItems: Array<{ title: string; payload: string }> }) => {
      // Meta's own format: one menu per locale, "default" for everyone without a menu of their own.
      const menu = { locale: "default", composer_input_disabled: false, call_to_actions: args.menuItems.map(({ title, payload }) => ({ type: "postback", title, payload })) };
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/messenger-menu`, { persistent_menu: [menu] });
    },
  },
  {
    name: "zernio_delete_messenger_menu",
    description: "Remove the Facebook Messenger persistent menu from a connected Facebook account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Facebook account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}/messenger-menu`);
    },
  },
  {
    name: "zernio_get_telegram_commands",
    description: "Get the bot commands configured for a connected Telegram bot account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Telegram account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/telegram-commands`);
    },
  },
  {
    name: "zernio_set_telegram_commands",
    description: "Set bot commands for a connected Telegram bot (the /command list shown to users).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Telegram account ID"),
      commands: z.array(z.object({
        command: z.string().describe("Command without slash (e.g. 'start', 'help')"),
        description: z.string().describe("Short description shown to users"),
      })).describe("List of bot commands to register"),
    }),
    handler: async (args: { accountId: string; commands: Array<{ command: string; description: string }> }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/telegram-commands`, { commands: args.commands });
    },
  },
  {
    name: "zernio_delete_telegram_commands",
    description: "Remove all bot commands from a connected Telegram bot account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Telegram account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}/telegram-commands`);
    },
  },
  {
    name: "zernio_get_instagram_ice_breakers",
    description: "Get the Instagram DM ice breaker questions configured for a connected Instagram account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Instagram account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/instagram-ice-breakers`);
    },
  },
  {
    name: "zernio_set_instagram_ice_breakers",
    description: "Set Instagram DM ice breaker questions -- suggested questions shown to users who start a new DM conversation.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Instagram account ID"),
      iceBreakers: z.array(z.object({
        question: z.string().min(1).max(80).describe("The ice breaker question text, at most 80 characters"),
        payload: z.string().min(1).describe("Postback payload when user taps this question"),
      })).min(1).max(4).describe("One to four ice breaker questions. To remove them all, use zernio_delete_instagram_ice_breakers"),
    }),
    handler: async (args: { accountId: string; iceBreakers: Array<{ question: string; payload: string }> }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/instagram-ice-breakers`, { ice_breakers: args.iceBreakers });
    },
  },
  {
    name: "zernio_delete_instagram_ice_breakers",
    description: "Remove all Instagram DM ice breaker questions from a connected Instagram account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Instagram account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}/instagram-ice-breakers`);
    },
  },
  {
    name: "zernio_update_account",
    description: "Update a connected social media account's username or display name.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID to update"),
      username: z.string().optional().describe("Updated username for the account"),
      displayName: z.string().optional().describe("Updated display name for the account"),
    }),
    handler: async (args: { accountId: string; username?: string; displayName?: string }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}`, { username: args.username, displayName: args.displayName });
    },
  },
  {
    name: "zernio_disconnect_account",
    description: "Disconnect and remove a social media account from Zernio. It is kept for one hour (a WhatsApp Business app number up to 30 days): reconnecting the same account in that time restores it with its scheduled posts. After that it is deleted permanently and its scheduled posts are cancelled.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID to disconnect"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}`);
    },
  },
  {
    name: "zernio_get_single_account_health",
    description: "Check the health/connection status of a specific social account by ID -- whether its auth token is still valid.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio account ID to check"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/health`);
    },
  },
  {
    name: "zernio_get_reddit_subreddits",
    description: "Get subreddits available for a connected Reddit account -- needed for posting to subreddits.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Reddit account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/reddit-subreddits`);
    },
  },
  {
    name: "zernio_switch_linkedin_organization",
    description: "Switch a connected LinkedIn account between posting as the person and posting as an organization (company page). Posts go out under the new identity from then on.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio LinkedIn account ID"),
      accountType: z.enum(["personal", "organization"]).describe("Who the account posts as"),
      organizationId: z.string().optional().describe("The LinkedIn organization ID (from zernio_get_linkedin_organizations). Required when accountType is organization"),
      organizationName: z.string().optional().describe("The organization's name, from the same list. Required when accountType is organization"),
    }),
    handler: async (args: { accountId: string; accountType: "personal" | "organization"; organizationId?: string; organizationName?: string }) => {
      const path = apiPath`/v1/accounts/${args.accountId}/linkedin-organization`;
      if (args.accountType === "personal") return zernioRequest("PUT", path, { accountType: "personal" });
      if (!args.organizationId || !args.organizationName) {
        throw new Error("organizationId and organizationName are required when accountType is organization: take both from zernio_get_linkedin_organizations.");
      }
      return zernioRequest("PUT", path, {
        accountType: "organization",
        selectedOrganization: { id: args.organizationId, urn: `urn:li:organization:${args.organizationId}`, name: args.organizationName },
      });
    },
  },
  {
    name: "zernio_set_default_pinterest_board",
    description: "Set the default Pinterest board for a connected Pinterest account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Pinterest account ID"),
      boardId: z.string().describe("The Pinterest board ID to set as default"),
      boardName: z.string().optional().describe("The board's name, to store with it"),
    }),
    handler: async (args: { accountId: string; boardId: string; boardName?: string }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/pinterest-boards`, { defaultBoardId: args.boardId, defaultBoardName: args.boardName });
    },
  },
  {
    name: "zernio_set_default_youtube_playlist",
    description: "Store the default YouTube playlist of a connected YouTube account. Zernio does not add videos to it by itself: a post still has to name its playlist.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio YouTube account ID"),
      playlistId: z.string().describe("The YouTube playlist ID to set as default"),
      playlistName: z.string().optional().describe("The playlist's name, to store with it"),
    }),
    handler: async (args: { accountId: string; playlistId: string; playlistName?: string }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/youtube-playlists`, { defaultPlaylistId: args.playlistId, defaultPlaylistName: args.playlistName });
    },
  },
  {
    name: "zernio_set_default_reddit_subreddit",
    description: "Set the default subreddit for a connected Reddit account. Zernio answers 503 while Reddit blocks third-party apps.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Reddit account ID"),
      subreddit: z.string().describe("The subreddit name to set as default (without r/)"),
    }),
    handler: async (args: { accountId: string; subreddit: string }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/reddit-subreddits`, { defaultSubreddit: args.subreddit });
    },
  },
  {
    name: "zernio_update_facebook_page",
    description:
      "Switch which Facebook Page a connected account uses. DELETES DATA: for a Facebook account, Zernio permanently deletes what it stored for the old Page (conversations and messages, contacts only this account had, synced posts, follower history, its place in account groups; a group left empty is deleted too). Switching back does not restore it. To keep both Pages, connect the second one as its own account instead. Posts go to the new Page from then on, scheduled ones too unless they name their own Page. For a Meta Ads connection it only changes the Page ads run as and the Page whose leads are read; a classic Meta Ads connection has no such Page and answers 400. The Page itself on Facebook does not change.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Facebook account ID"),
      pageId: z.string().describe("The ID of the Page to use (from zernio_get_facebook_page)"),
      deleteOldPageData: z.literal(true).describe("Must be true: the user accepts that Zernio's stored data of the old Page is deleted for good"),
    }),
    handler: async (args: { accountId: string; pageId: string; deleteOldPageData: true }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/facebook-page`, { selectedPageId: args.pageId });
    },
  },
  {
    name: "zernio_get_gmb_reviews",
    description: "Get Google My Business reviews for a specific location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      pageSize: z.string().optional().describe("Number of reviews to return per page"),
      pageToken: z.string().optional().describe("Pagination token for the next page of results"),
    }),
    handler: async (args: { accountId: string; locationId: string; pageSize?: string; pageToken?: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-reviews`, undefined, { locationId: args.locationId, pageSize: args.pageSize, pageToken: args.pageToken });
    },
  },
  {
    name: "zernio_get_gmb_food_menus",
    description: "Get food menus for a Google My Business location (restaurants, cafes, etc.).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
    }),
    handler: async (args: { accountId: string; locationId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-food-menus`, undefined, { locationId: args.locationId });
    },
  },
  {
    name: "zernio_update_gmb_food_menus",
    description: "Update the food menus of a Google My Business location. Send every menu you want to keep, not only the changed one.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      menus: z
        .array(z.object({ labels: z.array(z.object({ displayName: z.string() }).loose()) }).loose())
        .describe("The full list of menus, in the form zernio_get_gmb_food_menus returns: [{ labels: [{ displayName, description, languageCode }], sections: [{ labels, items }], cuisines, sourceUrl }]"),
      updateMask: z.string().optional().describe("Field mask for a partial update, e.g. 'menus'"),
    }),
    handler: async (args: { accountId: string; locationId: string; menus: Record<string, unknown>[]; updateMask?: string }) => {
      return zernioRequest("PUT", apiPath`/v1/accounts/${args.accountId}/gmb-food-menus`, { menus: args.menus, updateMask: args.updateMask }, { locationId: args.locationId });
    },
  },
  {
    name: "zernio_get_gmb_location_details",
    description: "Get detailed information for a specific Google My Business location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      readMask: z
        .string()
        .optional()
        .describe("Comma-separated fields to return, e.g. 'regularHours,specialHours'. Available: name, title, phoneNumbers, categories, storefrontAddress, websiteUri, regularHours, specialHours, serviceArea, serviceItems, profile, openInfo, metadata, moreHours."),
    }),
    handler: async (args: { accountId: string; locationId: string; readMask?: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-location-details`, undefined, { locationId: args.locationId, readMask: args.readMask });
    },
  },
  {
    name: "zernio_update_gmb_location_details",
    description:
      "Update a Google Business Profile location (proxies Google's locations.patch). Pass only the fields to change; updateMask is built from them. " +
      "regularHours and specialHours replace the whole list on Google, so send every period you want to keep. " +
      "Times are HH:MM (24h); days are MONDAY..SUNDAY. A special-hours day with closed=true needs only startDate.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().optional().describe("The GMB location ID (from zernio_get_gmb_locations). Omit to use the account's selected location."),
      title: z.string().optional().describe("Business name (updateMask: title)"),
      description: z.string().optional().describe("Business description (updateMask: profile.description)"),
      websiteUri: z.string().optional().describe("Website URL (updateMask: websiteUri)"),
      phoneNumbers: z
        .object({
          primaryPhone: z.string().optional(),
          additionalPhones: z.array(z.string()).optional(),
        })
        .optional()
        .describe("Phone numbers; replaces both primary and additional numbers (updateMask: phoneNumbers)"),
      regularHours: z
        .object({ periods: z.array(hoursPeriod) })
        .optional()
        .describe("Weekly opening hours; replaces all periods (updateMask: regularHours)"),
      specialHours: z
        .object({ specialHourPeriods: z.array(specialHourPeriod) })
        .optional()
        .describe("Holiday or one-off hours; replaces all special periods (updateMask: specialHours)"),
      storefrontAddress: z.record(z.string(), z.unknown()).optional().describe("Google PostalAddress object (updateMask: storefrontAddress)"),
      categories: z.record(z.string(), z.unknown()).optional().describe("{ primaryCategory: { name }, additionalCategories: [{ name }] } (updateMask: categories)"),
      updateMask: z.string().optional().describe("Override the computed updateMask (comma-separated Google field paths)"),
    }),
    handler: async (args: GmbLocationDetailsArgs) => {
      const { accountId, locationId, updateMask } = args;
      const body: Record<string, unknown> = {};
      const mask: string[] = [];
      for (const key of GMB_LOCATION_FIELDS) {
        const value = args[key];
        if (value === undefined) continue;
        if (key === "description") {
          body.profile = { description: value };
          mask.push("profile.description");
        } else if (key === "regularHours") {
          body.regularHours = { periods: args.regularHours!.periods.map(withTimeOfDay) };
          mask.push(key);
        } else if (key === "specialHours") {
          body.specialHours = { specialHourPeriods: args.specialHours!.specialHourPeriods.map(withTimeOfDay) };
          mask.push(key);
        } else {
          body[key] = value;
          mask.push(key);
        }
      }
      if (mask.length === 0) {
        throw new Error("Pass at least one field to update (title, description, websiteUri, phoneNumbers, regularHours, specialHours, storefrontAddress, categories).");
      }
      body.updateMask = updateMask ?? mask.join(",");
      return zernioRequest("PUT", apiPath`/v1/accounts/${accountId}/gmb-location-details`, body, { locationId });
    },
  },
  {
    name: "zernio_get_gmb_media",
    description: "Get media (photos/videos) for a Google My Business location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      pageSize: z.string().optional().describe("Number of media items to return per page"),
      pageToken: z.string().optional().describe("Pagination token for the next page of results"),
    }),
    handler: async (args: { accountId: string; locationId: string; pageSize?: string; pageToken?: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-media`, undefined, { locationId: args.locationId, pageSize: args.pageSize, pageToken: args.pageToken });
    },
  },
  {
    name: "zernio_upload_gmb_media",
    description: "Upload a photo or video to a Google My Business location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      mediaUrl: z.string().describe("Public URL of the media file to upload"),
      category: z
        .enum(["CATEGORY_UNSPECIFIED", "COVER", "PROFILE", "LOGO", "EXTERIOR", "INTERIOR", "PRODUCT", "FOOD_AND_DRINK", "MENU", "COMMON_AREA", "ROOMS", "TEAMS", "AT_WORK", "ADDITIONAL"])
        .describe("Where the photo appears on the listing"),
      mediaFormat: z.enum(["PHOTO", "VIDEO"]).optional().describe("Whether the file is a photo or a video"),
      description: z.string().optional().describe("Description of the photo"),
    }),
    handler: async (args: { accountId: string; locationId: string; mediaUrl: string; category: string; mediaFormat?: "PHOTO" | "VIDEO"; description?: string }) => {
      return zernioRequest(
        "POST",
        apiPath`/v1/accounts/${args.accountId}/gmb-media`,
        { sourceUrl: args.mediaUrl, category: args.category, mediaFormat: args.mediaFormat, description: args.description },
        { locationId: args.locationId },
      );
    },
  },
  {
    name: "zernio_delete_gmb_media",
    description: "Delete a media item from a Google My Business location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      mediaId: z.string().describe("The media item ID to delete"),
    }),
    handler: async (args: { accountId: string; locationId: string; mediaId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}/gmb-media`, undefined, { locationId: args.locationId, mediaId: args.mediaId });
    },
  },
  {
    name: "zernio_get_gmb_attributes",
    description: "Get business attributes for a Google My Business location (amenities, accessibility, etc.).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
    }),
    handler: async (args: { accountId: string; locationId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-attributes`, undefined, { locationId: args.locationId });
    },
  },
  {
    name: "zernio_update_gmb_attributes",
    description: "Update business attributes for a Google My Business location. Only the attributes you pass change; attributeMask is built from their names.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      attributes: z
        .array(gmbAttribute)
        .min(1)
        .describe("The attributes to set, in the form zernio_get_gmb_attributes returns, e.g. [{ name: 'has_delivery', valueType: 'BOOL', values: [true] }]"),
    }),
    handler: async (args: { accountId: string; locationId: string; attributes: z.infer<typeof gmbAttribute>[] }) => {
      return zernioRequest(
        "PUT",
        apiPath`/v1/accounts/${args.accountId}/gmb-attributes`,
        { attributes: args.attributes, attributeMask: args.attributes.map((a) => a.name).join(",") },
        { locationId: args.locationId },
      );
    },
  },
  {
    name: "zernio_get_gmb_place_actions",
    description: "Get place action links for a Google My Business location (order food, book appointment, etc.).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
    }),
    handler: async (args: { accountId: string; locationId: string }) => {
      return zernioRequest("GET", apiPath`/v1/accounts/${args.accountId}/gmb-place-actions`, undefined, { locationId: args.locationId });
    },
  },
  {
    name: "zernio_create_gmb_place_action",
    description: "Create a place action link for a Google My Business location (e.g. order food URL, booking URL).",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      actionType: z
        .enum(["APPOINTMENT", "ONLINE_APPOINTMENT", "DINING_RESERVATION", "FOOD_ORDERING", "FOOD_DELIVERY", "FOOD_TAKEOUT", "SHOP_ONLINE"])
        .describe("The action type"),
      url: z.string().describe("The URL for the action link"),
    }),
    handler: async (args: { accountId: string; locationId: string; actionType: string; url: string }) => {
      return zernioRequest("POST", apiPath`/v1/accounts/${args.accountId}/gmb-place-actions`, { placeActionType: args.actionType, uri: args.url }, { locationId: args.locationId });
    },
  },
  {
    name: "zernio_delete_gmb_place_action",
    description: "Delete a place action link from a Google My Business location.",
    inputSchema: z.object({
      accountId: z.string().describe("The Zernio Google Business account ID"),
      locationId: z.string().describe("The GMB location ID"),
      name: z.string().describe("The link's resource name from zernio_get_gmb_place_actions, e.g. locations/123/placeActionLinks/456"),
    }),
    handler: async (args: { accountId: string; locationId: string; name: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/accounts/${args.accountId}/gmb-place-actions`, undefined, { locationId: args.locationId, name: args.name });
    },
  },
];

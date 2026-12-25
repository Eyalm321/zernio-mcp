import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

// What a headless connect hands to redirectUrl, and the list and select tools need back.
const tempToken = z.string().describe("tempToken from the redirect (or from zernio_get_pending_connection_data)");
const pendingDataToken = z.string().describe("pendingDataToken from the redirect. Valid for 1 hour, or until a selection is saved");
const connectToken = z.string().describe("connect_token from the redirect. Valid for 15 minutes");
const userProfile = z.record(z.string(), z.unknown()).describe("userProfile from the redirect, decoded to an object (or from zernio_get_pending_connection_data)");
const refreshToken = z.string().optional().describe("refreshToken, if the redirect or the pending data has one");
const expiresIn = z.number().int().optional().describe("expiresIn (seconds), if the redirect or the pending data has one");

const connectHeader = (token?: string) => ({ "X-Connect-Token": token });

export const connectTools = [
  {
    name: "zernio_get_connect_url",
    description: "Get the OAuth authorization URL for connecting a social media account to a Zernio profile. Returns a URL the user must open in their browser to authorize. By default Zernio shows its own page for choosing a Page, board, location or organization. With headless the choice is left to the zernio_list_..._for_connect and zernio_select_... tools.",
    inputSchema: z.object({
      platform: z.string().describe("Platform to connect: twitter, instagram, facebook, linkedin, tiktok, youtube, pinterest, reddit, bluesky, threads, googlebusiness, telegram, snapchat, whatsapp"),
      profileId: z.string().describe("The Zernio profile ID to attach the account to"),
      redirectUrl: z.string().optional().describe("Absolute URL the browser goes to afterwards, with the result in its query. With headless it receives account tokens, so it must be an address the user controls. Required with headless. For LinkedIn, add pendingDataOnly=true to its query to keep the tokens out of the URL"),
      headless: z.boolean().optional().describe("Skip Zernio's selection page: the redirect then carries the tokens the list and select tools take"),
    }),
    handler: async (args: { platform: string; profileId: string; redirectUrl?: string; headless?: boolean }) => {
      if (args.headless && !args.redirectUrl) throw new Error("redirectUrl is required with headless: the tokens for the select tools arrive there.");
      return zernioRequest("GET", apiPath`/v1/connect/${args.platform}`, undefined, {
        profileId: args.profileId,
        redirect_url: args.redirectUrl,
        headless: args.headless,
      });
    },
  },
  {
    name: "zernio_connect_bluesky",
    description: "Connect a Bluesky account using handle and app password (Bluesky uses credentials instead of OAuth).",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID to attach the account to"),
      identifier: z.string().describe("Bluesky handle (e.g. user.bsky.social) or email address"),
      appPassword: z.string().describe("Bluesky app password (generate in Bluesky Settings -> App Passwords)"),
    }),
    handler: async (args: { profileId: string; identifier: string; appPassword: string }) => {
      // The API takes the profile only inside state, as {userId}-{profileId}.
      const { currentUserId } = await zernioRequest<{ currentUserId?: string }>("GET", "/v1/users");
      if (!currentUserId) throw new Error("Zernio did not say which user this API key belongs to, so the Bluesky account cannot be connected.");
      return zernioRequest("POST", "/v1/connect/bluesky/credentials", {
        identifier: args.identifier,
        appPassword: args.appPassword,
        state: `${currentUserId}-${args.profileId}`,
      });
    },
  },
  {
    name: "zernio_connect_telegram_start",
    description: "Start connecting a Telegram channel or group: returns an access code, valid for 15 minutes. The user adds the Zernio bot to the channel or group as an admin, then sends the bot the code followed by @yourchannel.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID to attach the Telegram account to"),
    }),
    handler: async (args: { profileId: string }) => {
      return zernioRequest("GET", "/v1/connect/telegram", undefined, { profileId: args.profileId });
    },
  },
  {
    name: "zernio_connect_telegram_verify",
    description: "Check whether the user has sent the access code to the Zernio bot. Status is pending, connected (with the new account) or expired (start again). The same check as zernio_check_telegram_connection.",
    inputSchema: z.object({
      code: z.string().describe("The access code from zernio_connect_telegram_start"),
    }),
    handler: async (args: { code: string }) => {
      return zernioRequest("PATCH", "/v1/connect/telegram", undefined, { code: args.code });
    },
  },
  {
    name: "zernio_check_telegram_connection",
    description: "Check if a Telegram channel or group has been connected after starting the connection flow. Status is pending, connected (with the new account) or expired (start again).",
    inputSchema: z.object({
      code: z.string().describe("The access code from zernio_connect_telegram_start"),
    }),
    handler: async (args: { code: string }) => {
      return zernioRequest("PATCH", "/v1/connect/telegram", undefined, { code: args.code });
    },
  },
  {
    name: "zernio_connect_whatsapp",
    description: "Connect a WhatsApp Business account by providing Meta Business credentials. This moves the account's webhook delivery to Zernio: its events stop reaching any callback URL set before, at once. Do not unsubscribe your Meta app from the account afterwards: that cuts off Zernio too, until you connect again.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID to attach WhatsApp to"),
      accessToken: z.string().describe("Permanent System User access token from Meta Business Suite"),
      wabaId: z.string().describe("WhatsApp Business Account ID (WABA ID)"),
      phoneNumberId: z.string().describe("Phone Number ID from Meta WhatsApp Manager"),
      pin: z.string().regex(/^\d{6}$/).optional().describe("The number's 6-digit two-step verification PIN. Required if two-step verification is on"),
    }),
    handler: async (args: { profileId: string; accessToken: string; wabaId: string; phoneNumberId: string; pin?: string }) => {
      return zernioRequest("POST", "/v1/connect/whatsapp/credentials", {
        profileId: args.profileId,
        accessToken: args.accessToken,
        wabaId: args.wabaId,
        phoneNumberId: args.phoneNumberId,
        pin: args.pin,
      });
    },
  },
  {
    name: "zernio_list_facebook_pages_for_connect",
    description: "After a headless Facebook connect, list available Facebook Pages to choose which one to connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID from the OAuth flow"),
      tempToken,
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; tempToken: string; connectToken?: string }) => {
      const answer = await zernioRequest<{ pages?: { access_token?: string; [field: string]: unknown }[] }>(
        "GET", "/v1/connect/facebook/select-page", undefined, { profileId: args.profileId },
        { "X-Temp-Token": args.tempToken, ...connectHeader(args.connectToken) }
      );
      // Each Page comes with its own access token. The select tool does not need it, and the answer goes to the model.
      return answer.pages ? { ...answer, pages: answer.pages.map(({ access_token: _token, ...page }) => page) } : answer;
    },
  },
  {
    name: "zernio_select_facebook_page",
    description: "Connect a specific Facebook Page after a headless Facebook connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID"),
      pageId: z.string().describe("The Facebook Page ID to connect"),
      tempToken,
      userProfile,
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; pageId: string; tempToken: string; userProfile: Record<string, unknown>; connectToken?: string }) => {
      return zernioRequest("POST", "/v1/connect/facebook/select-page", {
        profileId: args.profileId,
        pageId: args.pageId,
        tempToken: args.tempToken,
        userProfile: args.userProfile,
      }, undefined, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_list_snapchat_profiles_for_connect",
    description: "After a headless Snapchat connect, list the Snapchat Public Profiles to choose which one to connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID from the OAuth flow"),
      tempToken,
      connectToken,
    }),
    handler: async (args: { profileId: string; tempToken: string; connectToken: string }) => {
      return zernioRequest("GET", "/v1/connect/snapchat/select-profile", undefined, {
        profileId: args.profileId,
        tempToken: args.tempToken,
      }, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_select_snapchat_profile",
    description: "Connect a specific Snapchat Public Profile after a headless Snapchat connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID"),
      snapchatProfileId: z.string().describe("The Snapchat Public Profile ID to connect"),
      displayName: z.string().describe("The Public Profile's display_name, from the same list"),
      username: z.string().optional().describe("The Public Profile's username, from the same list"),
      tempToken,
      userProfile,
      refreshToken,
      expiresIn,
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; snapchatProfileId: string; displayName: string; username?: string; tempToken: string; userProfile: Record<string, unknown>; refreshToken?: string; expiresIn?: number; connectToken?: string }) => {
      return zernioRequest("POST", "/v1/connect/snapchat/select-profile", {
        profileId: args.profileId,
        selectedPublicProfile: { id: args.snapchatProfileId, display_name: args.displayName, username: args.username },
        tempToken: args.tempToken,
        userProfile: args.userProfile,
        refreshToken: args.refreshToken,
        expiresIn: args.expiresIn,
      }, undefined, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_get_pending_connection_data",
    description: "Get what a headless connect left to choose from, with the tokens the select tools need. For LinkedIn, Google Business, Snapchat and Pinterest, whose redirect carries a pendingDataToken. Can be repeated until the selection is saved.",
    inputSchema: z.object({
      pendingDataToken,
    }),
    handler: async (args: { pendingDataToken: string }) => {
      return zernioRequest("GET", "/v1/connect/pending-data", undefined, { token: args.pendingDataToken });
    },
  },
  {
    name: "zernio_list_google_business_locations_for_connect",
    description: "After a headless Google Business connect, list available locations to choose which one to connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID from the OAuth flow"),
      pendingDataToken,
      search: z.string().optional().describe("Search on the business name, for a login with many locations"),
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; pendingDataToken: string; search?: string; connectToken?: string }) => {
      return zernioRequest("GET", "/v1/connect/googlebusiness/locations", undefined, {
        profileId: args.profileId,
        pendingDataToken: args.pendingDataToken,
        search: args.search,
      }, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_select_google_business_location",
    description: "Connect a specific Google Business location after a headless Google Business connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID"),
      locationId: z.string().describe("The Google Business location ID to connect"),
      pendingDataToken,
      googleAccountName: z.string().optional().describe("The Google account that owns the location, from the same list (\"accounts/123\"). Recommended"),
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; locationId: string; pendingDataToken: string; googleAccountName?: string; connectToken?: string }) => {
      return zernioRequest("POST", "/v1/connect/googlebusiness/select-location", {
        profileId: args.profileId,
        locationId: args.locationId,
        accountId: args.googleAccountName,
        pendingDataToken: args.pendingDataToken,
      }, undefined, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_list_linkedin_organizations_for_connect",
    description: "After a headless LinkedIn connect, get the details (logo, vanity name, website) of organizations to choose from. The organizations themselves, with their names, come with the redirect or from zernio_get_pending_connection_data.",
    inputSchema: z.object({
      organizationIds: z.array(z.string()).min(1).max(100).describe("The LinkedIn organization IDs to look up"),
      tempToken,
    }),
    handler: async (args: { organizationIds: string[]; tempToken: string }) => {
      return zernioRequest("GET", "/v1/connect/linkedin/organizations", undefined, { orgIds: args.organizationIds.join(",") }, { "X-Temp-Token": args.tempToken });
    },
  },
  {
    name: "zernio_select_linkedin_organization",
    description: "Finish a headless LinkedIn connect, as the person or as an organization (company page).",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID"),
      accountType: z.enum(["personal", "organization"]).describe("Who the account posts as"),
      organizationId: z.string().optional().describe("The LinkedIn organization ID. Required when accountType is organization"),
      organizationName: z.string().optional().describe("The organization's name. Required when accountType is organization"),
      tempToken,
      userProfile,
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; accountType: "personal" | "organization"; organizationId?: string; organizationName?: string; tempToken: string; userProfile: Record<string, unknown>; connectToken?: string }) => {
      const asOrganization = args.accountType === "organization";
      if (asOrganization && (!args.organizationId || !args.organizationName)) {
        throw new Error("organizationId and organizationName are required when accountType is organization: take both from zernio_get_pending_connection_data.");
      }
      return zernioRequest("POST", "/v1/connect/linkedin/select-organization", {
        profileId: args.profileId,
        tempToken: args.tempToken,
        userProfile: args.userProfile,
        accountType: args.accountType,
        selectedOrganization: asOrganization
          ? { id: args.organizationId, urn: `urn:li:organization:${args.organizationId}`, name: args.organizationName }
          : undefined,
      }, undefined, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_list_pinterest_boards_for_connect",
    description: "After a headless Pinterest connect, list available boards to choose which one to connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID from the OAuth flow"),
      tempToken,
      connectToken,
    }),
    handler: async (args: { profileId: string; tempToken: string; connectToken: string }) => {
      return zernioRequest("GET", "/v1/connect/pinterest/select-board", undefined, {
        profileId: args.profileId,
        tempToken: args.tempToken,
      }, connectHeader(args.connectToken));
    },
  },
  {
    name: "zernio_select_pinterest_board",
    description: "Connect a Pinterest account with a specific board after a headless Pinterest connect.",
    inputSchema: z.object({
      profileId: z.string().describe("The Zernio profile ID"),
      boardId: z.string().describe("The Pinterest board ID to connect"),
      boardName: z.string().optional().describe("The board's name, to show with it"),
      tempToken,
      userProfile: userProfile.optional(),
      refreshToken,
      expiresIn,
      connectToken: connectToken.optional(),
    }),
    handler: async (args: { profileId: string; boardId: string; boardName?: string; tempToken: string; userProfile?: Record<string, unknown>; refreshToken?: string; expiresIn?: number; connectToken?: string }) => {
      return zernioRequest("POST", "/v1/connect/pinterest/select-board", {
        profileId: args.profileId,
        boardId: args.boardId,
        boardName: args.boardName,
        tempToken: args.tempToken,
        userProfile: args.userProfile,
        refreshToken: args.refreshToken,
        expiresIn: args.expiresIn,
      }, undefined, connectHeader(args.connectToken));
    },
  },
];

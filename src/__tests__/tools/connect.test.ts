import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { connectTools } from "../../tools/connect.js";

const mockRequest = vi.mocked(zernioRequest);
const find = (name: string): any => connectTools.find((t) => t.name === name)!;

const userProfile = { id: "u-1", username: "jo" };
const noConnectToken = { "X-Connect-Token": undefined };
const withConnectToken = { "X-Connect-Token": "conn-1" };

describe("connectTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 17 tools", () => {
    expect(connectTools).toHaveLength(17);
  });

  it("has no duplicate tool names", () => {
    const names = connectTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(connectTools.map((t) => [t.name, t] as const))("%s has a description and a schema", (_name, tool) => {
    expect(tool.description).toBeTruthy();
    expect(tool.inputSchema).toBeDefined();
  });

  describe("zernio_get_connect_url", () => {
    const tool = find("zernio_get_connect_url");

    it("asks for Zernio's own selection page by default", async () => {
      await tool.handler({ platform: "twitter", profileId: "prof-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/twitter", undefined, { profileId: "prof-1" });
    });

    it("sends headless and the redirect URL", async () => {
      await tool.handler({ platform: "linkedin", profileId: "prof-1", redirectUrl: "https://example.com/done", headless: true });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/linkedin", undefined, {
        profileId: "prof-1",
        redirect_url: "https://example.com/done",
        headless: true,
      });
    });

    it("refuses headless without a redirect URL", async () => {
      await expect(tool.handler({ platform: "linkedin", profileId: "prof-1", headless: true })).rejects.toThrow(/redirectUrl is required/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_connect_bluesky", () => {
    const tool = find("zernio_connect_bluesky");
    const args = { profileId: "prof-1", identifier: "user.bsky.social", appPassword: "xxx-yyy" };

    it("puts the caller's user ID and the profile in state", async () => {
      mockRequest.mockResolvedValueOnce({ currentUserId: "user-9", users: [] });
      await tool.handler(args);
      expect(mockRequest).toHaveBeenNthCalledWith(1, "GET", "/v1/users");
      expect(mockRequest).toHaveBeenNthCalledWith(2, "POST", "/v1/connect/bluesky/credentials", {
        identifier: "user.bsky.social",
        appPassword: "xxx-yyy",
        state: "user-9-prof-1",
      });
    });

    it("sends no password when the user ID is unknown", async () => {
      mockRequest.mockResolvedValueOnce({ users: [] });
      await expect(tool.handler(args)).rejects.toThrow(/which user this API key belongs to/);
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Telegram", () => {
    it("starts with the profile", async () => {
      await find("zernio_connect_telegram_start").handler({ profileId: "prof-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/telegram", undefined, { profileId: "prof-1" });
    });

    it.each(["zernio_connect_telegram_verify", "zernio_check_telegram_connection"])("%s asks for the code's status", async (name) => {
      await find(name).handler({ code: "ZRN-123" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/connect/telegram", undefined, { code: "ZRN-123" });
    });
  });

  describe("zernio_connect_whatsapp", () => {
    const tool = find("zernio_connect_whatsapp");
    const args = { profileId: "prof-1", accessToken: "tok-123", wabaId: "waba-4", phoneNumberId: "phone-5" };

    it("sends the credentials", async () => {
      await tool.handler({ ...args, pin: "123456" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/connect/whatsapp/credentials", { ...args, pin: "123456" });
    });

    it("takes only a 6-digit PIN", () => {
      expect(tool.inputSchema.safeParse(args).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...args, pin: "123456" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...args, pin: "12345" }).success).toBe(false);
    });
  });

  describe("Facebook Pages", () => {
    it("lists with the token in a header, not in the URL", async () => {
      await find("zernio_list_facebook_pages_for_connect").handler({ profileId: "prof-1", tempToken: "temp-1", connectToken: "conn-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/facebook/select-page", undefined, { profileId: "prof-1" }, {
        "X-Temp-Token": "temp-1",
        "X-Connect-Token": "conn-1",
      });
    });

    it("leaves the access token of each Page out of the answer", async () => {
      mockRequest.mockResolvedValueOnce({ pages: [{ id: "page-7", name: "Shop", access_token: "made-up-page-token" }], truncated: false });
      const result = await find("zernio_list_facebook_pages_for_connect").handler({ profileId: "prof-1", tempToken: "temp-1" });
      expect(result).toEqual({ pages: [{ id: "page-7", name: "Shop" }], truncated: false });
    });

    it("selects with the token and the user profile", async () => {
      await find("zernio_select_facebook_page").handler({ profileId: "prof-1", pageId: "page-7", tempToken: "temp-1", userProfile });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/connect/facebook/select-page",
        { profileId: "prof-1", pageId: "page-7", tempToken: "temp-1", userProfile },
        undefined,
        noConnectToken
      );
    });
  });

  describe("Snapchat profiles", () => {
    it("lists with both tokens", async () => {
      await find("zernio_list_snapchat_profiles_for_connect").handler({ profileId: "prof-1", tempToken: "temp-1", connectToken: "conn-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/snapchat/select-profile", undefined, { profileId: "prof-1", tempToken: "temp-1" }, withConnectToken);
    });

    it("selects with the profile as an object", async () => {
      await find("zernio_select_snapchat_profile").handler({
        profileId: "prof-1",
        snapchatProfileId: "snap-1",
        displayName: "Jo's Shop",
        username: "joshop",
        tempToken: "temp-1",
        userProfile,
        refreshToken: "ref-1",
        expiresIn: 1800,
        connectToken: "conn-1",
      });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/connect/snapchat/select-profile",
        {
          profileId: "prof-1",
          selectedPublicProfile: { id: "snap-1", display_name: "Jo's Shop", username: "joshop" },
          tempToken: "temp-1",
          userProfile,
          refreshToken: "ref-1",
          expiresIn: 1800,
        },
        undefined,
        withConnectToken
      );
    });
  });

  describe("zernio_get_pending_connection_data", () => {
    it("sends the token from the redirect", async () => {
      await find("zernio_get_pending_connection_data").handler({ pendingDataToken: "pend-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/pending-data", undefined, { token: "pend-1" });
    });
  });

  describe("Google Business locations", () => {
    it("lists with the pending data token and a search", async () => {
      await find("zernio_list_google_business_locations_for_connect").handler({ profileId: "prof-1", pendingDataToken: "pend-1", search: "Main St" });
      expect(mockRequest).toHaveBeenCalledWith(
        "GET",
        "/v1/connect/googlebusiness/locations",
        undefined,
        { profileId: "prof-1", pendingDataToken: "pend-1", search: "Main St" },
        noConnectToken
      );
    });

    it("selects with the owning Google account", async () => {
      await find("zernio_select_google_business_location").handler({
        profileId: "prof-1",
        locationId: "loc-1",
        pendingDataToken: "pend-1",
        googleAccountName: "accounts/123",
        connectToken: "conn-1",
      });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/connect/googlebusiness/select-location",
        { profileId: "prof-1", locationId: "loc-1", accountId: "accounts/123", pendingDataToken: "pend-1" },
        undefined,
        withConnectToken
      );
    });
  });

  describe("LinkedIn organizations", () => {
    const list = find("zernio_list_linkedin_organizations_for_connect");
    const select = find("zernio_select_linkedin_organization");
    const args = { profileId: "prof-1", tempToken: "temp-1", userProfile };

    it("looks up the IDs with the token in a header, not in the URL", async () => {
      await list.handler({ organizationIds: ["1", "2"], tempToken: "temp-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/linkedin/organizations", undefined, { orgIds: "1,2" }, { "X-Temp-Token": "temp-1" });
    });

    it("looks up 1 to 100 organizations", () => {
      const ids = (n: number) => ({ tempToken: "temp-1", organizationIds: Array.from({ length: n }, (_, i) => String(i)) });
      expect(list.inputSchema.safeParse(ids(0)).success).toBe(false);
      expect(list.inputSchema.safeParse(ids(100)).success).toBe(true);
      expect(list.inputSchema.safeParse(ids(101)).success).toBe(false);
    });

    it("selects an organization", async () => {
      await select.handler({ ...args, accountType: "organization", organizationId: "456", organizationName: "Acme" });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/connect/linkedin/select-organization",
        { ...args, accountType: "organization", selectedOrganization: { id: "456", urn: "urn:li:organization:456", name: "Acme" } },
        undefined,
        noConnectToken
      );
    });

    it("selects the person", async () => {
      await select.handler({ ...args, accountType: "personal", connectToken: "conn-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/connect/linkedin/select-organization", { ...args, accountType: "personal" }, undefined, withConnectToken);
    });

    it("asks for the organization's ID and name", async () => {
      await expect(select.handler({ ...args, accountType: "organization", organizationId: "456" })).rejects.toThrow(/organizationName are required/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("the connect token", () => {
    it.each([
      ["zernio_select_facebook_page", { pageId: "page-1", tempToken: "temp-1", userProfile }],
      ["zernio_list_google_business_locations_for_connect", { pendingDataToken: "pend-1" }],
      ["zernio_select_pinterest_board", { boardId: "board-1", tempToken: "temp-1" }],
    ])("%s sends it in the header", async (name, args) => {
      await find(name).handler({ profileId: "prof-1", ...args, connectToken: "conn-1" });
      expect(mockRequest.mock.lastCall![4]).toEqual(withConnectToken);
    });

    it.each(["zernio_list_snapchat_profiles_for_connect", "zernio_list_pinterest_boards_for_connect"])("%s requires it", (name) => {
      const input = { profileId: "prof-1", tempToken: "temp-1" };
      expect(find(name).inputSchema.safeParse({ ...input, connectToken: "conn-1" }).success).toBe(true);
      expect(find(name).inputSchema.safeParse(input).success).toBe(false);
    });
  });

  describe("Pinterest boards", () => {
    it("lists with both tokens", async () => {
      await find("zernio_list_pinterest_boards_for_connect").handler({ profileId: "prof-1", tempToken: "temp-1", connectToken: "conn-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/connect/pinterest/select-board", undefined, { profileId: "prof-1", tempToken: "temp-1" }, withConnectToken);
    });

    it("selects with the token and what else the redirect had", async () => {
      await find("zernio_select_pinterest_board").handler({ profileId: "prof-1", boardId: "board-1", boardName: "Shop", tempToken: "temp-1", userProfile, refreshToken: "ref-1", expiresIn: 60 });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/connect/pinterest/select-board",
        { profileId: "prof-1", boardId: "board-1", boardName: "Shop", tempToken: "temp-1", userProfile, refreshToken: "ref-1", expiresIn: 60 },
        undefined,
        noConnectToken
      );
    });
  });
});

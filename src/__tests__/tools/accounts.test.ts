import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { accountTools } from "../../tools/accounts.js";

const mockRequest = vi.mocked(zernioRequest);

describe("accountTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 42 tools", () => {
    expect(accountTools).toHaveLength(42);
  });

  it("has no duplicate tool names", () => {
    const names = accountTools.map((t: any) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  // 1. zernio_list_accounts
  describe("zernio_list_accounts", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_list_accounts")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_list_accounts");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ platform: "instagram" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts", undefined, { platform: "instagram" });
    });

    it("calls zernioRequest correctly without optional params", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts", undefined, { platform: undefined });
    });
  });

  // 2. zernio_get_follower_stats
  describe("zernio_get_follower_stats", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_follower_stats")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_follower_stats");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/follower-stats", undefined, { accountIds: "acc-123" });
    });
  });

  // 3. zernio_get_account_health
  describe("zernio_get_account_health", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_account_health")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_account_health");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/health");
    });

    it("checks every account without an accountId", async () => {
      await tool.handler({});
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/health");
    });
  });

  // 4. zernio_get_linkedin_mentions
  describe("zernio_get_linkedin_mentions", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_linkedin_mentions")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_linkedin_mentions");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", url: "linkedin.com/in/example" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/linkedin-mentions", undefined, { url: "linkedin.com/in/example" });
    });

    it("requires url", () => {
      expect(tool.inputSchema.safeParse({ accountId: "acc-123" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ accountId: "acc-123", url: "linkedin.com/in/example" }).success).toBe(true);
    });
  });

  // 5. zernio_get_facebook_page
  describe("zernio_get_facebook_page", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_facebook_page")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_facebook_page");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/facebook-page");
    });
  });

  // 6. zernio_get_linkedin_organizations
  describe("zernio_get_linkedin_organizations", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_linkedin_organizations")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_linkedin_organizations");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/linkedin-organizations");
    });
  });

  // 7. zernio_get_reddit_flairs
  describe("zernio_get_reddit_flairs", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_reddit_flairs")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_reddit_flairs");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", subreddit: "typescript" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/reddit-flairs", undefined, { subreddit: "typescript" });
    });
  });

  // 8. zernio_get_gmb_locations
  describe("zernio_get_gmb_locations", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_locations")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_gmb_locations");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-locations");
    });
  });

  // 9. zernio_get_pinterest_boards
  describe("zernio_get_pinterest_boards", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_pinterest_boards")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_pinterest_boards");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/pinterest-boards");
    });
  });

  // 10. zernio_get_youtube_playlists
  describe("zernio_get_youtube_playlists", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_youtube_playlists")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_youtube_playlists");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/youtube-playlists");
    });
  });

  // 11. zernio_get_tiktok_creator_info
  describe("zernio_get_tiktok_creator_info", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_tiktok_creator_info")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_tiktok_creator_info");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", mediaType: "photo" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/tiktok/creator-info", undefined, { mediaType: "photo" });
    });
  });

  // 12. zernio_get_messenger_menu
  describe("zernio_get_messenger_menu", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_messenger_menu")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_messenger_menu");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/messenger-menu");
    });
  });

  // 13. zernio_set_messenger_menu
  describe("zernio_set_messenger_menu", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_messenger_menu")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_set_messenger_menu");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("sends the items as one default menu in Meta's format", async () => {
      const menuItems = [{ title: "Help", payload: "HELP" }, { title: "FAQ", payload: "FAQ" }];
      await tool.handler({ accountId: "acc-123", menuItems });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/messenger-menu", {
        persistent_menu: [
          {
            locale: "default",
            composer_input_disabled: false,
            call_to_actions: [
              { type: "postback", title: "Help", payload: "HELP" },
              { type: "postback", title: "FAQ", payload: "FAQ" },
            ],
          },
        ],
      });
    });

    it("takes one to three items", () => {
      const items = (n: number) => ({ accountId: "a", menuItems: Array(n).fill({ title: "Help", payload: "HELP" }) });
      expect([0, 1, 3, 4].map((n) => tool.inputSchema.safeParse(items(n)).success)).toEqual([false, true, true, false]);
    });
  });

  // 14. zernio_delete_messenger_menu
  describe("zernio_delete_messenger_menu", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_delete_messenger_menu")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_delete_messenger_menu");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123/messenger-menu");
    });
  });

  // 15. zernio_get_telegram_commands
  describe("zernio_get_telegram_commands", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_telegram_commands")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_telegram_commands");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/telegram-commands");
    });
  });

  // 16. zernio_set_telegram_commands
  describe("zernio_set_telegram_commands", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_telegram_commands")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_set_telegram_commands");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      const commands = [{ command: "start", description: "Start the bot" }, { command: "help", description: "Get help" }];
      await tool.handler({ accountId: "acc-123", commands });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/telegram-commands", { commands });
    });
  });

  // 17. zernio_delete_telegram_commands
  describe("zernio_delete_telegram_commands", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_delete_telegram_commands")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_delete_telegram_commands");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123/telegram-commands");
    });
  });

  // 18. zernio_get_instagram_ice_breakers
  describe("zernio_get_instagram_ice_breakers", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_instagram_ice_breakers")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_get_instagram_ice_breakers");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/instagram-ice-breakers");
    });
  });

  // 19. zernio_set_instagram_ice_breakers
  describe("zernio_set_instagram_ice_breakers", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_instagram_ice_breakers")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_set_instagram_ice_breakers");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      const iceBreakers = [{ question: "What are your hours?", payload: "HOURS" }];
      await tool.handler({ accountId: "acc-123", iceBreakers });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/instagram-ice-breakers", { ice_breakers: iceBreakers });
    });

    it("refuses a fifth question and one over 80 characters", () => {
      const input = (n: number, question: string) => ({ accountId: "a", iceBreakers: Array(n).fill({ question, payload: "P" }) });
      expect(tool.inputSchema.safeParse(input(4, "q".repeat(80))).success).toBe(true);
      expect(tool.inputSchema.safeParse(input(5, "q")).success).toBe(false);
      expect(tool.inputSchema.safeParse(input(1, "q".repeat(81))).success).toBe(false);
    });

    it("refuses an empty list, question or payload", () => {
      const input = (iceBreakers: object[]) => ({ accountId: "a", iceBreakers });
      expect(tool.inputSchema.safeParse(input([])).success).toBe(false);
      expect(tool.inputSchema.safeParse(input([{ question: "", payload: "P" }])).success).toBe(false);
      expect(tool.inputSchema.safeParse(input([{ question: "q", payload: "" }])).success).toBe(false);
    });
  });

  // 20. zernio_delete_instagram_ice_breakers
  describe("zernio_delete_instagram_ice_breakers", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_delete_instagram_ice_breakers")!;

    it("exists with correct name", () => {
      expect(tool).toBeDefined();
      expect(tool.name).toBe("zernio_delete_instagram_ice_breakers");
    });

    it("has a description", () => {
      expect(tool.description).toBeTruthy();
    });

    it("has a valid input schema", () => {
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123/instagram-ice-breakers");
    });
  });

  // 21. zernio_update_account
  describe("zernio_update_account", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_update_account")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", username: "newuser", displayName: "New Name" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123", { username: "newuser", displayName: "New Name" });
    });
  });

  // 22. zernio_disconnect_account
  describe("zernio_disconnect_account", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_disconnect_account")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123");
    });
  });

  // 23. zernio_get_single_account_health
  describe("zernio_get_single_account_health", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_single_account_health")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/health");
    });
  });

  // 24. zernio_get_reddit_subreddits
  describe("zernio_get_reddit_subreddits", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_reddit_subreddits")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/reddit-subreddits");
    });
  });

  // 25. zernio_switch_linkedin_organization
  describe("zernio_switch_linkedin_organization", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_switch_linkedin_organization")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("switches to an organization", async () => {
      await tool.handler({ accountId: "acc-123", accountType: "organization", organizationId: "456", organizationName: "Acme" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/linkedin-organization", {
        accountType: "organization",
        selectedOrganization: { id: "456", urn: "urn:li:organization:456", name: "Acme" },
      });
    });

    it("switches back to the person", async () => {
      await tool.handler({ accountId: "acc-123", accountType: "personal" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/linkedin-organization", { accountType: "personal" });
    });

    it("asks for the organization's ID and name", async () => {
      await expect(tool.handler({ accountId: "acc-123", accountType: "organization", organizationId: "456" })).rejects.toThrow(/organizationName are required/);
      await expect(tool.handler({ accountId: "acc-123", accountType: "organization", organizationName: "Acme" })).rejects.toThrow(/organizationName are required/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  // 26. zernio_set_default_pinterest_board
  describe("zernio_set_default_pinterest_board", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_default_pinterest_board")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", boardId: "board-789", boardName: "Recipes" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/pinterest-boards", { defaultBoardId: "board-789", defaultBoardName: "Recipes" });
    });
  });

  // 27. zernio_set_default_youtube_playlist
  describe("zernio_set_default_youtube_playlist", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_default_youtube_playlist")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", playlistId: "pl-456", playlistName: "Shorts" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/youtube-playlists", { defaultPlaylistId: "pl-456", defaultPlaylistName: "Shorts" });
    });
  });

  // 28. zernio_set_default_reddit_subreddit
  describe("zernio_set_default_reddit_subreddit", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_set_default_reddit_subreddit")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", subreddit: "typescript" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/reddit-subreddits", { defaultSubreddit: "typescript" });
    });
  });

  // 29. zernio_update_facebook_page
  describe("zernio_update_facebook_page", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_update_facebook_page")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", pageId: "page-7", deleteOldPageData: true });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/facebook-page", { selectedPageId: "page-7" });
    });

    it("asks to accept the deletion of the old Page's data", () => {
      const input = { accountId: "acc-123", pageId: "page-7" };
      expect(tool.description).toContain("permanently deletes");
      expect(tool.inputSchema.safeParse({ ...input, deleteOldPageData: true }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ ...input, deleteOldPageData: false }).success).toBe(false);
      expect(tool.inputSchema.safeParse(input).success).toBe(false);
    });
  });

  // 30. zernio_get_gmb_reviews
  describe("zernio_get_gmb_reviews", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_reviews")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", pageSize: "10", pageToken: "token-abc" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-reviews", undefined, { locationId: "loc-1", pageSize: "10", pageToken: "token-abc" });
    });
  });

  // 31. zernio_get_gmb_food_menus
  describe("zernio_get_gmb_food_menus", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_food_menus")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-food-menus", undefined, { locationId: "loc-1" });
    });
  });

  // 32. zernio_update_gmb_food_menus
  describe("zernio_update_gmb_food_menus", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_update_gmb_food_menus")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const menus = [{ labels: [{ displayName: "Lunch", languageCode: "en" }], sections: [{ labels: [{ displayName: "Soups" }] }], cuisines: ["AMERICAN"] }];
      const input = tool.inputSchema.parse({ accountId: "acc-123", locationId: "loc-1", menus, updateMask: "menus" });
      await tool.handler(input as any);
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/accounts/acc-123/gmb-food-menus", { menus, updateMask: "menus" }, { locationId: "loc-1" });
    });

    it("refuses a JSON string", () => {
      expect(tool.inputSchema.safeParse({ accountId: "a", locationId: "l", menus: "[]" }).success).toBe(false);
    });
  });

  // 33. zernio_get_gmb_location_details
  describe("zernio_get_gmb_location_details", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_location_details")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-location-details", undefined, { locationId: "loc-1", readMask: undefined });
    });

    it("passes readMask as a query parameter", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", readMask: "specialHours" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-location-details", undefined, { locationId: "loc-1", readMask: "specialHours" });
    });
  });

  // 34. zernio_update_gmb_location_details
  describe("zernio_update_gmb_location_details", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_update_gmb_location_details")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    const path = "/v1/accounts/acc-123/gmb-location-details";

    it("sends locationId as a query parameter and builds updateMask from the fields given", async () => {
      const specialHours = { specialHourPeriods: [{ startDate: { year: 2026, month: 11, day: 26 }, closed: true }] };
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", specialHours });
      expect(mockRequest).toHaveBeenCalledWith("PUT", path, { specialHours, updateMask: "specialHours" }, { locationId: "loc-1" });
    });

    it("maps regularHours", async () => {
      const regularHours = { periods: [{ openDay: "MONDAY", openTime: "09:00", closeDay: "MONDAY", closeTime: "17:00" }] };
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", regularHours } as any);
      const sent = { periods: [{ openDay: "MONDAY", openTime: { hours: 9 }, closeDay: "MONDAY", closeTime: { hours: 17 } }] };
      expect(mockRequest).toHaveBeenCalledWith("PUT", path, { regularHours: sent, updateMask: "regularHours" }, { locationId: "loc-1" });
    });

    it("sends HH:MM times as Google TimeOfDay objects (minutes only when not 0, 24:00 as hours 24)", async () => {
      const regularHours = { periods: [{ openDay: "SATURDAY", openTime: "09:30", closeDay: "SATURDAY", closeTime: "24:00" }, { openDay: "SUNDAY", openTime: "00:00", closeDay: "SUNDAY", closeTime: "17:45" }] };
      const specialHours = { specialHourPeriods: [
        { startDate: { year: 2026, month: 12, day: 24 }, openTime: "10:00", closeTime: "14:30" },
        { startDate: { year: 2026, month: 12, day: 25 }, closed: true },
      ] };
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", regularHours, specialHours } as any);
      const body = mockRequest.mock.calls[0][2];
      expect(body.regularHours.periods).toEqual([
        { openDay: "SATURDAY", openTime: { hours: 9, minutes: 30 }, closeDay: "SATURDAY", closeTime: { hours: 24 } },
        { openDay: "SUNDAY", openTime: { hours: 0 }, closeDay: "SUNDAY", closeTime: { hours: 17, minutes: 45 } },
      ]);
      expect(body.specialHours.specialHourPeriods).toEqual([
        { startDate: { year: 2026, month: 12, day: 24 }, openTime: { hours: 10 }, closeTime: { hours: 14, minutes: 30 } },
        { startDate: { year: 2026, month: 12, day: 25 }, closed: true },
      ]);
      expect(body.updateMask).toBe("regularHours,specialHours");
      expect(JSON.stringify(body)).not.toMatch(/"\d\d:\d\d"/);
    });

    it("maps description to profile.description", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", description: "A business" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", path, { profile: { description: "A business" }, updateMask: "profile.description" }, { locationId: "loc-1" });
    });

    it("maps title, websiteUri, phoneNumbers, storefrontAddress and categories in one call", async () => {
      const phoneNumbers = { primaryPhone: "+1 757-555-0100" };
      const storefrontAddress = { regionCode: "US", addressLines: ["1 Main St"] };
      const categories = { primaryCategory: { name: "categories/gcid:clothing_store" } };
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", title: "My Biz", websiteUri: "https://example.com", phoneNumbers, storefrontAddress, categories });
      expect(mockRequest).toHaveBeenCalledWith(
        "PUT",
        path,
        { title: "My Biz", websiteUri: "https://example.com", phoneNumbers, storefrontAddress, categories, updateMask: "title,websiteUri,phoneNumbers,storefrontAddress,categories" },
        { locationId: "loc-1" },
      );
    });

    it("uses an explicit updateMask when given", async () => {
      await tool.handler({ accountId: "acc-123", title: "My Biz", updateMask: "title" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", path, { title: "My Biz", updateMask: "title" }, { locationId: undefined });
    });

    it("rejects a call with no fields to update", async () => {
      await expect(tool.handler({ accountId: "acc-123", locationId: "loc-1" })).rejects.toThrow(/at least one field/);
      expect(mockRequest).not.toHaveBeenCalled();
    });

    it("schema rejects times that are not HH:MM and unknown days", () => {
      const period = (openTime: string, openDay = "MONDAY") => ({ accountId: "a", regularHours: { periods: [{ openDay, openTime, closeDay: "MONDAY", closeTime: "17:00" }] } });
      expect(tool.inputSchema.safeParse(period("09:00")).success).toBe(true);
      expect(tool.inputSchema.safeParse(period("9am")).success).toBe(false);
      expect(tool.inputSchema.safeParse(period("25:00")).success).toBe(false);
      expect(tool.inputSchema.safeParse(period("09:00", "MON")).success).toBe(false);
    });
  });

  // 35. zernio_get_gmb_media
  describe("zernio_get_gmb_media", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_media")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", pageSize: "5", pageToken: "tok-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-media", undefined, { locationId: "loc-1", pageSize: "5", pageToken: "tok-1" });
    });
  });

  // 36. zernio_upload_gmb_media
  describe("zernio_upload_gmb_media", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_upload_gmb_media")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", mediaUrl: "https://example.com/photo.jpg", category: "COVER", mediaFormat: "PHOTO", description: "Front" });
      expect(mockRequest).toHaveBeenCalledWith(
        "POST",
        "/v1/accounts/acc-123/gmb-media",
        { sourceUrl: "https://example.com/photo.jpg", category: "COVER", mediaFormat: "PHOTO", description: "Front" },
        { locationId: "loc-1" },
      );
    });

    it("offers the categories the API has", () => {
      expect(tool.inputSchema.shape.category.options).toEqual([
        "CATEGORY_UNSPECIFIED", "COVER", "PROFILE", "LOGO", "EXTERIOR", "INTERIOR", "PRODUCT",
        "FOOD_AND_DRINK", "MENU", "COMMON_AREA", "ROOMS", "TEAMS", "AT_WORK", "ADDITIONAL",
      ]);
    });
  });

  // 37. zernio_delete_gmb_media
  describe("zernio_delete_gmb_media", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_delete_gmb_media")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", mediaId: "media-99" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123/gmb-media", undefined, { locationId: "loc-1", mediaId: "media-99" });
    });
  });

  // 38. zernio_get_gmb_attributes
  describe("zernio_get_gmb_attributes", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_attributes")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-attributes", undefined, { locationId: "loc-1" });
    });
  });

  // 39. zernio_update_gmb_attributes
  describe("zernio_update_gmb_attributes", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_update_gmb_attributes")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("builds attributeMask from the attribute names", async () => {
      const attributes = [
        { name: "has_delivery", valueType: "BOOL" as const, values: [true] },
        { name: "pay_credit_card_types_accepted", valueType: "REPEATED_ENUM" as const, repeatedEnumValue: { setValues: ["visa"] } },
      ];
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", attributes });
      expect(mockRequest).toHaveBeenCalledWith(
        "PUT",
        "/v1/accounts/acc-123/gmb-attributes",
        { attributes, attributeMask: "has_delivery,pay_credit_card_types_accepted" },
        { locationId: "loc-1" },
      );
    });

    it("refuses an empty list and a JSON string", () => {
      expect(tool.inputSchema.safeParse({ accountId: "a", locationId: "l", attributes: [] }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ accountId: "a", locationId: "l", attributes: '{"wifi":true}' }).success).toBe(false);
    });
  });

  // 40. zernio_get_gmb_place_actions
  describe("zernio_get_gmb_place_actions", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_get_gmb_place_actions")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/accounts/acc-123/gmb-place-actions", undefined, { locationId: "loc-1" });
    });
  });

  // 41. zernio_create_gmb_place_action
  describe("zernio_create_gmb_place_action", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_create_gmb_place_action")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", actionType: "FOOD_ORDERING", url: "https://order.example.com" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/accounts/acc-123/gmb-place-actions", { placeActionType: "FOOD_ORDERING", uri: "https://order.example.com" }, { locationId: "loc-1" });
    });
  });

  // 42. zernio_delete_gmb_place_action
  describe("zernio_delete_gmb_place_action", () => {
    const tool = accountTools.find((t: any) => t.name === "zernio_delete_gmb_place_action")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-123", locationId: "loc-1", name: "locations/1/placeActionLinks/55" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/accounts/acc-123/gmb-place-actions", undefined, { locationId: "loc-1", name: "locations/1/placeActionLinks/55" });
    });
  });
});

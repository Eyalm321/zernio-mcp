import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
  zernioMultipart: vi.fn().mockResolvedValue({ total: 1, valid: 1, invalid: 0, results: [], warnings: [] }),
}));

import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zernioRequest, zernioMultipart } from "../../client.js";
import { postTools, toCsv, parseCsvRecords } from "../../tools/posts.js";

const mockRequest = vi.mocked(zernioRequest);
const mockMultipart = vi.mocked(zernioMultipart);

describe("postTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
    mockMultipart.mockClear();
  });

  it("exports 26 tools", () => {
    expect(postTools).toHaveLength(26);
  });

  it("has no duplicate tool names", () => {
    const names = postTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_list_posts", () => {
    const tool = postTools.find((t) => t.name === "zernio_list_posts")!;
    it("exists with description and schema", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", status: "published", limit: 10, dateFrom: "2024-01-01", dateTo: "2024-12-31" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts", undefined, {
        accountId: "acc-1", status: "published", limit: 10, dateFrom: "2024-01-01", dateTo: "2024-12-31",
      });
    });
  });

  describe("zernio_get_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_get_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/post-1");
    });
  });

  describe("zernio_create_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_create_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({
        content: "Hello!",
        platforms: [{ platform: "twitter", accountId: "acc-1" }],
        mediaItems: [{ type: "image", url: "https://media.zernio.com/test.jpg" }],
        publishNow: true,
        tags: ["promo"],
      });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts", {
        content: "Hello!",
        title: undefined,
        platforms: [{ platform: "twitter", accountId: "acc-1" }],
        mediaItems: [{ type: "image", url: "https://media.zernio.com/test.jpg" }],
        scheduledFor: undefined,
        publishNow: true,
        isDraft: undefined,
        tags: ["promo"],
        timezone: undefined,
      });
    });
  });

  describe("zernio_update_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_update_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1", content: "Updated", mediaItems: undefined, scheduledFor: undefined, tags: undefined });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/posts/post-1", {
        content: "Updated", mediaItems: undefined, scheduledFor: undefined, tags: undefined,
      });
    });
  });

  describe("zernio_delete_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_delete_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/posts/post-1");
    });
  });

  describe("zernio_publish_post_now", () => {
    const tool = postTools.find((t) => t.name === "zernio_publish_post_now")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/posts/post-1", { isDraft: false, publishNow: true });
    });
  });

  describe("zernio_duplicate_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_duplicate_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("reads the post and creates a draft from it", async () => {
      mockRequest.mockResolvedValueOnce({ post: {
        _id: "post-1", status: "published", scheduledFor: "2026-01-01T00:00:00Z", title: "T", content: "Hello",
        mediaItems: [{ type: "image", url: "https://x/i.png" }], tags: ["a"], timezone: "America/New_York", profileId: "prof-1",
        platforms: [
          { platform: "instagram", accountId: { _id: "acc-ig", username: "u" }, status: "published", platformPostId: "99", customContent: "IG text" },
          { platform: "linkedin", accountId: "acc-li", customMedia: [{ type: "image", url: "https://x/l.png" }] },
        ],
      } });
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenNthCalledWith(1, "GET", "/v1/posts/post-1");
      expect(mockRequest).toHaveBeenNthCalledWith(2, "POST", "/v1/posts", {
        isDraft: true, title: "T", content: "Hello", mediaItems: [{ type: "image", url: "https://x/i.png" }],
        platforms: [
          { platform: "instagram", accountId: "acc-ig", customContent: "IG text", customMedia: undefined, platformSpecificData: undefined },
          { platform: "linkedin", accountId: "acc-li", customContent: undefined, customMedia: [{ type: "image", url: "https://x/l.png" }], platformSpecificData: undefined },
        ],
        tags: ["a"], hashtags: undefined, mentions: undefined, timezone: "America/New_York", profileId: "prof-1",
      });
    });
    it("never calls the missing duplicate route", async () => {
      mockRequest.mockResolvedValueOnce({ post: { content: "x", platforms: [] } });
      await tool.handler({ postId: "post-1" });
      expect(mockRequest.mock.calls.some((c) => String(c[1]).endsWith("/duplicate"))).toBe(false);
    });
    it("refuses a Facebook target whose text has a facebook.com link, before creating", async () => {
      mockRequest.mockResolvedValueOnce({ post: { content: "https://facebook.com/x/posts/1", platforms: [{ platform: "facebook", accountId: "a" }] } });
      // duplicate_post takes only postId: the message must point at the source post, not customContent.
      await expect(tool.handler({ postId: "post-1" })).rejects.toThrow(/1609008.*source post's Facebook text/);
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
    it("fails clearly when the post is missing", async () => {
      mockRequest.mockResolvedValueOnce({});
      await expect(tool.handler({ postId: "nope" })).rejects.toThrow(/nope not found/);
    });
    it("refuses a post whose text was not retained, before creating", async () => {
      mockRequest.mockResolvedValueOnce({ post: {
        contentNotRetained: true, title: null, content: null,
        platforms: [{ platform: "instagram", accountId: "acc-ig", customContent: null }],
      } });
      await expect(tool.handler({ postId: "post-1" })).rejects.toThrow(/not retained/);
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
    it("sends null text fields from the read as absent, not null", async () => {
      mockRequest.mockResolvedValueOnce({ post: {
        title: null, content: "hi",
        platforms: [{ platform: "linkedin", accountId: "acc-li", customContent: null, customMedia: null, platformSpecificData: null }],
      } });
      await tool.handler({ postId: "post-1" });
      const body = mockRequest.mock.calls[1][2] as Record<string, unknown>;
      expect(JSON.stringify(body)).not.toContain("null");
      expect(body).toMatchObject({ isDraft: true, content: "hi", platforms: [{ platform: "linkedin", accountId: "acc-li" }] });
    });
  });

  describe("zernio_retry_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_retry_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts/post-1/retry");
    });
  });

  describe("zernio_list_post_queue", () => {
    const tool = postTools.find((t) => t.name === "zernio_list_post_queue")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "acc-1", limit: 20 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts", undefined, {
        status: "scheduled", sortBy: "scheduled-asc", accountId: "acc-1", limit: 20,
      });
    });
    it("takes a limit up to 500", () => {
      expect(tool.inputSchema.safeParse({ limit: 500 }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ limit: 501 }).success).toBe(false);
    });
  });

  describe("zernio_upload_media", () => {
    const tool = postTools.find((t) => t.name === "zernio_upload_media")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ url: "https://example.com/img.jpg", target: "instagram" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/media/prepare", {
        url: "https://example.com/img.jpg", target: "instagram",
      });
    });
    it("takes only a target the API knows", () => {
      const url = "https://example.com/img.jpg";
      expect(tool.inputSchema.safeParse({ url, target: "instagram" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ url, target: "myspace" }).success).toBe(false);
    });
  });

  describe("zernio_get_media_presigned_url", () => {
    const tool = postTools.find((t) => t.name === "zernio_get_media_presigned_url")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ filename: "photo.jpg", contentType: "image/jpeg" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/media/presign", {
        filename: "photo.jpg", contentType: "image/jpeg",
      });
    });
  });

  describe("zernio_list_media", () => {
    const tool = postTools.find((t) => t.name === "zernio_list_media")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ type: "image", limit: 50 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/media", undefined, {
        type: "image", limit: 50,
      });
    });
  });

  describe("zernio_delete_media", () => {
    const tool = postTools.find((t) => t.name === "zernio_delete_media")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ mediaId: "media-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/media/media-1");
    });
  });

  describe("zernio_list_post_labels", () => {
    const tool = postTools.find((t) => t.name === "zernio_list_post_labels")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({} as any);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/labels");
    });
  });

  describe("zernio_get_post_approval_status", () => {
    const tool = postTools.find((t) => t.name === "zernio_get_post_approval_status")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/post-1");
    });
  });

  describe("zernio_approve_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_approve_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1", note: "Looks good!" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts/post-1/review", { decision: "approve", comment: "Looks good!" });
    });
  });

  describe("zernio_reject_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_reject_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1", reason: "Needs revision" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts/post-1/review", { decision: "reject", comment: "Needs revision" });
    });
  });

  describe("zernio_validate_post_content", () => {
    const tool = postTools.find((t) => t.name === "zernio_validate_post_content")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const post = { content: "Test post", platforms: [{ platform: "instagram" }] };
      await tool.handler(post);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/tools/validate/post", post);
    });
  });

  describe("zernio_bulk_upload_posts", () => {
    const tool = postTools.find((t) => t.name === "zernio_bulk_upload_posts")!;
    const sentCsv = async () => {
      const [path, form, params] = mockMultipart.mock.calls[0];
      return { path, params, file: (form as FormData).get("file") as File };
    };
    it("uploads rows as a CSV file with dryRun", async () => {
      await tool.handler({
        rows: [
          { post_content: 'Hello, "world"', platforms: "instagram", profiles: "P", schedule_time: "2026-09-01 10:00", tz: "America/New_York" },
          { post_content: "Two", platforms: "linkedin", profiles: "P", is_draft: true },
        ],
        dryRun: true,
      });
      expect(mockRequest).not.toHaveBeenCalled();
      const { path, params, file } = await sentCsv();
      expect(path).toBe("/v1/posts/bulk-upload");
      expect(params).toEqual({ dryRun: true });
      expect(file.name).toBe("posts.csv");
      expect(await file.text()).toBe(
        'post_content,platforms,profiles,schedule_time,tz,is_draft\r\n"Hello, ""world""",instagram,P,2026-09-01 10:00,America/New_York,\r\nTwo,linkedin,P,,,true\r\n'
      );
    });
    it("uploads a CSV file as given", async () => {
      const dir = mkdtempSync(join(tmpdir(), "zbulk-"));
      const f = join(dir, "week.csv");
      writeFileSync(f, "post_content,platforms,profiles,is_draft\nhi,instagram,P,true\n");
      await tool.handler({ csvPath: f });
      const { file } = await sentCsv();
      expect(file.name).toBe("week.csv");
      expect(await file.text()).toBe("post_content,platforms,profiles,is_draft\nhi,instagram,P,true\n");
    });
    it("refuses a facebook.com link in a Facebook row, naming the row, before uploading", async () => {
      await expect(tool.handler({ rows: [
        { post_content: "ok", platforms: "facebook", profiles: "P", is_draft: true },
        { post_content: "https://www.facebook.com/x/posts/1", platforms: "instagram, facebook", profiles: "P", is_draft: true },
      ] })).rejects.toThrow(/Row 2: .*1609008/);
      await expect(tool.handler({ rows: [{ post_content: "x", custom_content_facebook: "fb.watch/a", platforms: "facebook", profiles: "P", is_draft: true }] })).rejects.toThrow(/1609008.*custom_content_facebook \(or post_content\)/);
      const dir = mkdtempSync(join(tmpdir(), "zbulk-"));
      const f = join(dir, "fb.csv");
      writeFileSync(f, 'post_content,platforms,profiles,is_draft\n"see https://facebook.com/a, now",facebook,P,true\n');
      await expect(tool.handler({ csvPath: f })).rejects.toThrow(/Row 1: .*1609008/);
      expect(mockMultipart).not.toHaveBeenCalled();
    });
    it("checks the post text when the custom_content_facebook column is empty", async () => {
      const dir = mkdtempSync(join(tmpdir(), "zbulk-"));
      const f = join(dir, "fb-empty.csv");
      writeFileSync(f, "post_content,platforms,profiles,is_draft,custom_content_facebook\nhttps://facebook.com/x/posts/1,facebook,P,true,\n");
      await expect(tool.handler({ csvPath: f })).rejects.toThrow(/Row 1: .*1609008/);
      await expect(tool.handler({ rows: [{ post_content: "fb.watch/abc", platforms: "facebook", profiles: "P", is_draft: true, custom_content_facebook: "" }] })).rejects.toThrow(/1609008/);
      expect(mockMultipart).not.toHaveBeenCalled();
    });
    it("lets a facebook.com link through for other platforms or own Facebook text", async () => {
      await tool.handler({ rows: [
        { post_content: "https://facebook.com/x", platforms: "linkedin", profiles: "P", is_draft: true },
        { post_content: "https://facebook.com/x", custom_content_facebook: "our news", platforms: "facebook,linkedin", profiles: "P", is_draft: true },
      ] });
      expect(mockMultipart).toHaveBeenCalledTimes(1);
    });
    it("needs exactly one of rows or csvPath, and at least one row", async () => {
      await expect(tool.handler({})).rejects.toThrow(/exactly one/);
      await expect(tool.handler({ rows: [{ a: "1" }], csvPath: "/x.csv" })).rejects.toThrow(/exactly one/);
      await expect(tool.handler({ rows: [] })).rejects.toThrow(/No rows/);
    });
    it("refuses a csvPath that is not a .csv file, before reading it", async () => {
      await expect(tool.handler({ csvPath: "/home/u/.ssh/id_ed25519" })).rejects.toThrow(/\.csv file/);
      await expect(tool.handler({ csvPath: "/tmp/dir/" })).rejects.toThrow(/\.csv file/);
      expect(mockMultipart).not.toHaveBeenCalled();
    });
  });

  describe("CSV helpers", () => {
    it("round-trips quotes, commas and line breaks", () => {
      const rows = [{ a: 'x "q"', b: "1,2", c: "line\nbreak" }, { a: "plain", b: "", c: "" }];
      expect(parseCsvRecords(toCsv(rows))).toEqual(rows);
    });
    it("reads a BOM, CRLF and blank lines", () => {
      expect(parseCsvRecords("\uFEFFa,b\r\n1,2\r\n\r\n3,4")).toEqual([{ a: "1", b: "2" }, { a: "3", b: "4" }]);
    });
  });

  describe("zernio_edit_published_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_edit_published_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("sends platform and content", async () => {
      await tool.handler({ postId: "post-1", platform: "facebook", content: "Edited content" });
      expect(mockRequest.mock.calls[0]).toEqual(["POST", "/v1/posts/post-1/edit", { platform: "facebook", content: "Edited content" }]);
    });
    it("sends accountId when given", async () => {
      await tool.handler({ postId: "post-1", platform: "linkedin", content: "Edited", accountId: "acc-2" });
      expect(mockRequest.mock.calls[0]).toEqual(["POST", "/v1/posts/post-1/edit", { platform: "linkedin", content: "Edited", accountId: "acc-2" }]);
    });
    it("requires platform and content, rejects unknown platforms, has no media input", () => {
      expect(tool.inputSchema.safeParse({ postId: "p", content: "x" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ postId: "p", platform: "facebook" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ postId: "p", platform: "instagram", content: "x" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ postId: "p", platform: "facebook", content: "x" }).success).toBe(true);
      expect(Object.keys((tool.inputSchema as unknown as { shape: Record<string, unknown> }).shape)).not.toContain("mediaIds");
    });
  });

  describe("path ids", () => {
    it("encodes an id holding ../ and ? into one segment", async () => {
      const tool = postTools.find((t) => t.name === "zernio_get_post")!;
      await tool.handler({ postId: "../accounts?x=1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/..%2Faccounts%3Fx%3D1");
    });
  });

  describe("zernio_unpublish_post", () => {
    const tool = postTools.find((t) => t.name === "zernio_unpublish_post")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1", platform: "facebook" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts/post-1/unpublish", { platform: "facebook" });
    });
  });

  describe("zernio_update_post_metadata", () => {
    const tool = postTools.find((t) => t.name === "zernio_update_post_metadata")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const changes = {
        platform: "youtube" as const, accountId: "acc-1", title: "New title", description: "New text", tags: ["promo"], categoryId: "22",
        privacyStatus: "unlisted" as const, thumbnailUrl: "https://example.com/t.jpg", madeForKids: false, playlistId: "PL1",
      };
      await tool.handler({ postId: "post-1", ...changes });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/posts/post-1/update-metadata", changes);
    });
    it("asks for the platform", () => {
      expect(tool.inputSchema.safeParse({ postId: "p", platform: "facebook" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ postId: "p" }).success).toBe(false);
    });
    it("takes a title up to 100 characters", () => {
      const title = (length: number) => tool.inputSchema.safeParse({ postId: "p", platform: "youtube", title: "x".repeat(length) }).success;
      expect(title(100)).toBe(true);
      expect(title(101)).toBe(false);
    });
  });

  describe("zernio_get_post_logs", () => {
    const tool = postTools.find((t) => t.name === "zernio_get_post_logs")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ postId: "post-1", limit: 25 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/post-1/logs", undefined, { limit: 25 });
    });
  });

  describe("zernio_get_publishing_logs", () => {
    const tool = postTools.find((t) => t.name === "zernio_get_publishing_logs")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ since: "2024-01-01", until: "2024-12-31", limit: 50 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/logs", undefined, {
        type: "publishing", days: 90, from: "2024-01-01", to: "2024-12-31", limit: 50,
      });
    });
  });

  describe("zernio_upload_media_direct", () => {
    const tool = postTools.find((t) => t.name === "zernio_upload_media_direct")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("has a valid input schema", () => { expect(tool.inputSchema).toBeDefined(); });
  });

  describe("zernio_upload_media_from_file", () => {
    const tool = postTools.find((t) => t.name === "zernio_upload_media_from_file")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("has a valid input schema", () => { expect(tool.inputSchema).toBeDefined(); });
  });

  describe("zernio_create_post facebook links", () => {
    const tool = postTools.find((t) => t.name === "zernio_create_post")!;
    it("refuses a facebook.com link for a Facebook target, before any request", async () => {
      mockRequest.mockClear();
      for (const content of ["see https://www.facebook.com/groups/1/posts/2", "fb.watch/abc", "m.facebook.com/events/9"]) {
        await expect(tool.handler({ content, platforms: [{ platform: "facebook", accountId: "a" }] })).rejects.toThrow(/1609008/);
      }
      await expect(tool.handler({ content: "hi", platforms: [{ platform: "Facebook", accountId: "a", customContent: "https://facebook.com/x" }] })).rejects.toThrow(/1609008/);
      expect(mockRequest).not.toHaveBeenCalled();
    });
    it("allows the link for other platforms, or when the Facebook text drops it", async () => {
      mockRequest.mockClear();
      await tool.handler({ content: "https://facebook.com/x", platforms: [{ platform: "linkedin", accountId: "l" }] });
      await tool.handler({ content: "https://facebook.com/x", platforms: [{ platform: "facebook", accountId: "a", customContent: "our news" }] });
      await tool.handler({ content: "notfacebook.company.example", platforms: [{ platform: "facebook", accountId: "a" }] });
      expect(mockRequest).toHaveBeenCalledTimes(3);
    });
  });
  describe("zernio_update_post facebook links", () => {
    const tool = postTools.find((t) => t.name === "zernio_update_post")!;
    it("refuses a facebook.com link when the post targets Facebook with no Facebook text of its own", async () => {
      mockRequest.mockResolvedValueOnce({ post: { platforms: [{ platform: "facebook", accountId: "a" }, { platform: "linkedin", accountId: "l" }] } });
      const err = await tool.handler({ postId: "p1", content: "https://www.facebook.com/x/posts/1" }).catch((e: Error) => e);
      expect(String(err)).toMatch(/1609008/);
      // update_post cannot set customContent, so the message must not tell the caller to.
      expect(String(err)).toMatch(/Remove the link from content/);
      expect(String(err)).not.toMatch(/customContent/);
      expect(mockRequest).toHaveBeenCalledTimes(1);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/posts/p1");
    });
    it("refuses when the Facebook target's customContent is empty", async () => {
      mockRequest.mockResolvedValueOnce({ post: { platforms: [{ platform: "facebook", accountId: "a", customContent: "" }] } });
      await expect(tool.handler({ postId: "p1", content: "fb.watch/abc" })).rejects.toThrow(/1609008/);
    });
    it("updates when the post has no Facebook target or its Facebook text is its own", async () => {
      mockRequest.mockResolvedValueOnce({ post: { platforms: [{ platform: "linkedin", accountId: "l" }] } });
      await tool.handler({ postId: "p1", content: "https://facebook.com/x" });
      mockRequest.mockResolvedValueOnce({ post: { platforms: [{ platform: "facebook", accountId: "a", customContent: "our news" }] } });
      await tool.handler({ postId: "p2", content: "https://facebook.com/x" });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/posts/p2", expect.objectContaining({ content: "https://facebook.com/x" }));
    });
    it("reads nothing extra when the new text has no such link", async () => {
      await tool.handler({ postId: "p1", content: "plain text" });
      expect(mockRequest).toHaveBeenCalledTimes(1);
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/posts/p1", expect.objectContaining({ content: "plain text" }));
    });
  });
});

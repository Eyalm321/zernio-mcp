import { z } from "zod";
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { zernioRequest, zernioMultipart } from "../client.js";
import { apiPath } from "../path.js";
import { validatePost, validatePostInput } from "./validation.js";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".avi": "video/avi",
  ".webm": "video/webm",
  ".m4v": "video/x-m4v",
  ".mpeg": "video/mpeg",
  ".mpg": "video/mpeg",
  ".pdf": "application/pdf",
};

const MEDIA_TARGETS = [
  "instagram", "instagram_story", "facebook", "facebook_reel", "facebook_story", "threads", "tiktok", "linkedin", "twitter",
  "bluesky", "pinterest", "reddit", "snapchat", "telegram", "googlebusiness", "youtube_thumbnail",
] as const;

// Facebook refuses a facebook.com link in a Page post (Graph subcode 1609008) and
// has no reshare API, so such a post always fails after counting against usage.
const FACEBOOK_LINK = /\b(?:https?:\/\/)?(?:[\w-]+\.)*(?:facebook\.com|fb\.watch|fb\.me|fb\.com)\b/i;

export function refuseFacebookLinks(
  content: string | undefined,
  platforms: Array<{ platform: string; customContent?: string }> | undefined,
  // Callers that cannot set per-platform text name what the caller can change instead.
  fix = "Remove the link from the Facebook text (customContent)"
): void {
  for (const p of platforms ?? []) {
    if (p.platform.toLowerCase() !== "facebook") continue;
    // An empty customContent falls back to the post text, as it does when Zernio publishes.
    const text = p.customContent || content || "";
    if (FACEBOOK_LINK.test(text)) {
      throw new Error(
        `Facebook refuses facebook.com links in a Page post (Graph 1609008) and has no way to reshare an existing Facebook post through the API. ${fix}, or share it by hand in Facebook.`
      );
    }
  }
}

// CSV for the bulk upload: header is every column any row uses, in first-seen order; a field with a comma,
// quote or line break is quoted with its quotes doubled (RFC 4180).
export function toCsv(rows: Array<Record<string, string | number | boolean>>): string {
  const cols: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  const cell = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map(cell).join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

// Reads a CSV with a header row into one object per data row (RFC 4180 quoting), so the facebook-link
// check also covers a file the caller hands in.
export function parseCsvRecords(text: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  const [header, ...data] = rows;
  if (!header) return [];
  const keys = header.map((h, i) => (i === 0 ? h.replace(/^\uFEFF/, "") : h).trim());
  return data.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}

// GET /v1/posts/{id} returns text fields as string | null; the create body takes string or nothing.
type SourcePost = {
  contentNotRetained?: boolean;
  title?: string | null;
  content?: string | null;
  mediaItems?: unknown[];
  platforms?: Array<{
    platform: string;
    accountId: string | { _id: string };
    customContent?: string | null;
    customMedia?: unknown[] | null;
    platformSpecificData?: Record<string, unknown> | null;
  }>;
  tags?: string[];
  hashtags?: string[];
  mentions?: string[];
  timezone?: string;
  profileId?: string;
};

export const postTools = [
  {
    name: "zernio_list_posts",
    description: "List all scheduled or published social media posts across connected accounts.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by account ID"),
      status: z.string().optional().describe("Filter by status: draft, scheduled, published, failed"),
      limit: z.number().optional().describe("Max posts to return"),
      dateFrom: z.string().optional().describe("Filter posts from this date (ISO format)"),
      dateTo: z.string().optional().describe("Filter posts to this date (ISO format)"),
    }),
    handler: async (args: { accountId?: string; status?: string; limit?: number; dateFrom?: string; dateTo?: string }) => {
      return zernioRequest("GET", "/v1/posts", undefined, {
        accountId: args.accountId,
        status: args.status,
        limit: args.limit,
        dateFrom: args.dateFrom,
        dateTo: args.dateTo,
      });
    },
  },
  {
    name: "zernio_get_post",
    description: "Get details for a specific post including its content, status, and performance.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID"),
    }),
    handler: async (args: { postId: string }) => {
      return zernioRequest("GET", apiPath`/v1/posts/${args.postId}`);
    },
  },
  {
    name: "zernio_create_post",
    description:
      "Create a new social media post. Provide platforms as an array of {platform, accountId} objects and media as mediaItems [{type, url}]. Use zernio_upload_media_from_file to get publicUrls for local files. Facebook cannot reshare an existing Facebook post: a facebook.com / fb.watch link in the text of a Facebook target is refused (Graph 1609008), so this tool rejects it before publishing.",
    inputSchema: z.object({
      content: z.string().optional().describe("Post caption/text. Optional when media is attached."),
      title: z.string().optional().describe("Post title (used for YouTube, LinkedIn articles)"),
      platforms: z.array(z.object({
        platform: z.string().describe("Platform name: twitter, instagram, facebook, linkedin, tiktok, youtube, pinterest, reddit, bluesky, threads, googlebusiness, telegram, snapchat"),
        accountId: z.string().describe("The Zernio account ID for this platform"),
        customContent: z.string().optional().describe("Platform-specific text override"),
        customMedia: z.array(z.object({
          type: z.string().describe("Media type: image, video, gif, or document"),
          url: z.string().describe("Public URL of the media file"),
        })).optional().describe("Platform-specific media override"),
        scheduledFor: z.string().optional().describe("Per-platform scheduled time override (ISO datetime)"),
        platformSpecificData: z.record(z.string(), z.unknown()).optional().describe("Platform-specific settings (e.g. Reddit: {subreddit, flairId}, Pinterest: {boardId}, YouTube: {privacyStatus, playlistId}, TikTok: {privacySetting, duetDisabled}, Facebook: {contentType: 'reel'|'story'}, Instagram: {contentType: 'story'}, LinkedIn: {visibility})"),
      })).optional().describe("Target platforms and accounts. Required for non-draft posts."),
      mediaItems: z.array(z.object({
        type: z.string().describe("Media type: image, video, gif, or document"),
        url: z.string().describe("Public URL of the media file (use publicUrl from zernio_upload_media_from_file)"),
      })).optional().describe("Media attachments for the post"),
      scheduledFor: z.string().optional().describe("ISO datetime to schedule the post"),
      publishNow: z.boolean().optional().describe("Set true to publish immediately"),
      isDraft: z.boolean().optional().describe("Set true to save as draft"),
      tags: z.array(z.string()).optional().describe("Tags/keywords for the post"),
      timezone: z.string().optional().describe("Timezone for scheduling (default: UTC)"),
    }),
    handler: async (args: {
      content?: string; title?: string;
      platforms?: Array<{ platform: string; accountId: string; customContent?: string; customMedia?: Array<{ type: string; url: string }>; scheduledFor?: string; platformSpecificData?: Record<string, unknown> }>;
      mediaItems?: Array<{ type: string; url: string }>;
      scheduledFor?: string; publishNow?: boolean; isDraft?: boolean;
      tags?: string[]; timezone?: string;
    }) => {
      refuseFacebookLinks(args.content, args.platforms);
      return zernioRequest("POST", "/v1/posts", {
        content: args.content,
        title: args.title,
        platforms: args.platforms,
        mediaItems: args.mediaItems,
        scheduledFor: args.scheduledFor,
        publishNow: args.publishNow,
        isDraft: args.isDraft,
        tags: args.tags,
        timezone: args.timezone,
      });
    },
  },
  {
    name: "zernio_update_post",
    description: "Update a draft or scheduled post's content, schedule, or media. New content with a facebook.com / fb.watch link is refused when the post targets Facebook without its own Facebook text (Graph 1609008), as in zernio_create_post.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to update"),
      content: z.string().optional().describe("Updated post content"),
      mediaItems: z.array(z.object({
        type: z.string().describe("Media type: image, video, gif, or document"),
        url: z.string().describe("Public URL of the media file"),
      })).optional().describe("Updated media attachments"),
      scheduledFor: z.string().optional().describe("Updated scheduled time (ISO format)"),
      tags: z.array(z.string()).optional().describe("Updated tags"),
    }),
    handler: async (args: { postId: string; content?: string; mediaItems?: Array<{ type: string; url: string }>; scheduledFor?: string; tags?: string[] }) => {
      // The update carries no platforms, so read the post's targets only when the new text has such a link.
      if (args.content && FACEBOOK_LINK.test(args.content)) {
        const current = (await zernioRequest("GET", apiPath`/v1/posts/${args.postId}`)) as { post?: { platforms?: Array<{ platform: string; customContent?: string }> } };
        // This tool sends no per-platform text, so the only fix it can offer is in content.
        refuseFacebookLinks(args.content, current?.post?.platforms, "Remove the link from content");
      }
      return zernioRequest("PUT", apiPath`/v1/posts/${args.postId}`, {
        content: args.content,
        mediaItems: args.mediaItems,
        scheduledFor: args.scheduledFor,
        tags: args.tags,
      });
    },
  },
  {
    name: "zernio_delete_post",
    description: "Delete a draft or scheduled post.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to delete"),
    }),
    handler: async (args: { postId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/posts/${args.postId}`);
    },
  },
  {
    name: "zernio_publish_post_now",
    description: "Publish an existing post now: a draft, or a scheduled post ahead of its time. Its text, media and targets stay as they are.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to publish now"),
    }),
    handler: async (args: { postId: string }) => {
      // Without isDraft: false a draft stays a draft, whatever publishNow says.
      return zernioRequest("PUT", apiPath`/v1/posts/${args.postId}`, { isDraft: false, publishNow: true });
    },
  },
  {
    name: "zernio_duplicate_post",
    description:
      "Duplicate an existing post as a new draft: same text, media, targets (with their custom text and media), tags and title; no schedule. A facebook.com / fb.watch link in the Facebook text is refused (Graph 1609008), as in zernio_create_post.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to duplicate"),
    }),
    handler: async (args: { postId: string }) => {
      // Zernio has no duplicate route (POST /v1/posts/{id}/duplicate answers endpoint_not_found), so read the
      // post and create a draft from the fields a create request accepts.
      const res = (await zernioRequest("GET", apiPath`/v1/posts/${args.postId}`)) as { post?: SourcePost };
      const post = res?.post;
      if (!post) throw new Error(`Post ${args.postId} not found`);
      // A team that does not retain content gets title, content and every customContent back as null
      // after publishing: a copy would be an empty draft.
      if (post.contentNotRetained) {
        throw new Error(`Post ${args.postId}'s text was not retained after publishing, so it cannot be duplicated`);
      }
      const platforms = (post.platforms ?? []).map((p) => ({
        platform: p.platform,
        accountId: typeof p.accountId === "object" && p.accountId !== null ? p.accountId._id : p.accountId,
        customContent: p.customContent ?? undefined,
        customMedia: p.customMedia ?? undefined,
        platformSpecificData: p.platformSpecificData ?? undefined,
      }));
      const content = post.content ?? undefined;
      // The copy takes only postId, so the fix is on the source post.
      refuseFacebookLinks(content, platforms, "Remove the link from the source post's Facebook text first");
      return zernioRequest("POST", "/v1/posts", {
        isDraft: true,
        title: post.title ?? undefined,
        content,
        mediaItems: post.mediaItems,
        platforms,
        tags: post.tags,
        hashtags: post.hashtags,
        mentions: post.mentions,
        timezone: post.timezone,
        profileId: post.profileId,
      });
    },
  },
  {
    name: "zernio_retry_post",
    description: "Retry a failed post -- attempt to republish a post that previously failed to publish.",
    inputSchema: z.object({
      postId: z.string().describe("The failed post ID to retry"),
    }),
    handler: async (args: { postId: string }) => {
      return zernioRequest("POST", apiPath`/v1/posts/${args.postId}/retry`);
    },
  },
  {
    name: "zernio_list_post_queue",
    description: "List the scheduled posts, soonest first.",
    inputSchema: z.object({
      accountId: z.string().optional().describe("Filter by account ID"),
      limit: z.number().int().min(1).max(500).optional().describe("Max posts to return (up to 500)"),
    }),
    handler: async (args: { accountId?: string; limit?: number }) => {
      return zernioRequest("GET", "/v1/posts", undefined, {
        status: "scheduled",
        sortBy: "scheduled-asc",
        accountId: args.accountId,
        limit: args.limit,
      });
    },
  },
  {
    name: "zernio_upload_media",
    description:
      "Turn an image or video at a public URL into a version the target platform accepts (format, size, dimensions). Returns url, to use in a post's mediaItems: the prepared file in Zernio storage, or the input URL when nothing had to change (changed is false). A file that already fits needs no upload: a post takes any public URL. A long video can take a few minutes; videos over 200 MB are refused. Up to 60 files an hour. For a local file, use zernio_upload_media_from_file.",
    inputSchema: z.object({
      url: z.string().describe("Public URL of the image or video"),
      target: z
        .enum(MEDIA_TARGETS)
        .describe("Where it will be published. twitter, googlebusiness and youtube_thumbnail take images only, facebook_reel videos only"),
    }),
    handler: async (args: { url: string; target: (typeof MEDIA_TARGETS)[number] }) => {
      return zernioRequest("POST", "/v1/media/prepare", { url: args.url, target: args.target });
    },
  },
  {
    name: "zernio_get_media_presigned_url",
    description: "Get a presigned URL for directly uploading media files to Zernio storage. Use for large files instead of URL-based upload.",
    inputSchema: z.object({
      filename: z.string().describe("The filename to upload (e.g. 'photo.jpg', 'video.mp4')"),
      contentType: z.string().describe("MIME type (e.g. 'image/jpeg', 'video/mp4')"),
    }),
    handler: async (args: { filename: string; contentType: string }) => {
      return zernioRequest("POST", "/v1/media/presign", { filename: args.filename, contentType: args.contentType });
    },
  },
  {
    name: "zernio_list_media",
    description: "List all uploaded media files in your Zernio media library.",
    inputSchema: z.object({
      type: z.string().optional().describe("Filter by type: image, video"),
      limit: z.number().optional().describe("Max media items to return"),
    }),
    handler: async (args: { type?: string; limit?: number }) => {
      return zernioRequest("GET", "/v1/media", undefined, { type: args.type, limit: args.limit });
    },
  },
  {
    name: "zernio_delete_media",
    description: "Delete a media file from the Zernio media library.",
    inputSchema: z.object({
      mediaId: z.string().describe("The media ID to delete"),
    }),
    handler: async (args: { mediaId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/media/${args.mediaId}`);
    },
  },
  {
    name: "zernio_list_post_labels",
    description: "List all post labels/tags used to organize posts.",
    inputSchema: z.object({}),
    handler: async (_args: Record<string, never>) => {
      return zernioRequest("GET", "/v1/posts/labels");
    },
  },
  {
    name: "zernio_get_post_approval_status",
    description:
      "Get a post with its approval state. status is pending_approval while it waits for a review; an approved post reads scheduled (later published), a rejected one draft. A reviewer's comment is in metadata.review.comment.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID"),
    }),
    handler: async (args: { postId: string }) => {
      return zernioRequest("GET", apiPath`/v1/posts/${args.postId}`);
    },
  },
  {
    name: "zernio_approve_post",
    description: "Approve a post whose status is pending_approval. It is scheduled for its scheduledFor time; if that time has passed, it publishes within a couple of minutes.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to approve"),
      note: z.string().optional().describe("Optional note for the post's author"),
    }),
    handler: async (args: { postId: string; note?: string }) => {
      return zernioRequest("POST", apiPath`/v1/posts/${args.postId}/review`, { decision: "approve", comment: args.note });
    },
  },
  {
    name: "zernio_reject_post",
    description: "Reject a post whose status is pending_approval. It goes back to draft.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to reject"),
      reason: z.string().optional().describe("Optional note for the post's author, for example what to change"),
    }),
    handler: async (args: { postId: string; reason?: string }) => {
      return zernioRequest("POST", apiPath`/v1/posts/${args.postId}/review`, { decision: "reject", comment: args.reason });
    },
  },
  {
    name: "zernio_validate_post_content",
    description: "Check a post against each target platform's rules without publishing it. The same check as zernio_validate_post.",
    inputSchema: validatePostInput,
    handler: validatePost,
  },
  {
    name: "zernio_bulk_upload_posts",
    description:
      "Create many posts at once through Zernio's CSV bulk upload. Give rows (one object per post, keys are CSV columns) or csvPath (a local .csv). Required per row: platforms, profiles, a schedule (schedule_time with tz, publish_now=true, use_queue=true or is_draft=true) and post_content, title or media_urls. Per-platform columns: schedule_time_<platform>, custom_content_<platform>, custom_media_<platform>. Unknown columns come back in warnings. Up to 5000 rows. dryRun=true validates without creating. A facebook.com / fb.watch link in a row's Facebook text is refused (Graph 1609008) before upload.",
    inputSchema: z.object({
      rows: z
        .array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])))
        .optional()
        .describe('One object per post, e.g. {post_content: "Hello", platforms: "instagram,facebook", profiles: "MyProfile", schedule_time: "2026-09-01 10:00", tz: "America/New_York"}'),
      csvPath: z.string().optional().describe("Absolute path to a CSV file with a header row (instead of rows)"),
      dryRun: z.boolean().optional().describe("Validate every row without creating posts"),
    }),
    handler: async (args: { rows?: Array<Record<string, string | number | boolean>>; csvPath?: string; dryRun?: boolean }) => {
      if (!!args.rows === !!args.csvPath) throw new Error("Give exactly one of rows or csvPath");
      // The file is uploaded as is: a wrong path must not send some other local file to Zernio.
      if (args.csvPath && extname(args.csvPath).toLowerCase() !== ".csv") {
        throw new Error(`csvPath must name a .csv file: ${args.csvPath}`);
      }
      const csv = args.rows ? toCsv(args.rows) : readFileSync(args.csvPath!, "utf8");
      const records = args.rows
        ? args.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)])))
        : parseCsvRecords(csv);
      if (records.length === 0) throw new Error("No rows to upload");
      if (records.length > 5000) throw new Error(`Zernio takes at most 5000 rows per upload (got ${records.length})`);
      records.forEach((row, i) => {
        const platforms = (row.platforms ?? "").toLowerCase().split(/[\s,;|]+/);
        if (!platforms.includes("facebook")) return;
        try {
          refuseFacebookLinks(
            row.post_content || row.content,
            [{ platform: "facebook", customContent: row.custom_content_facebook }],
            "Remove the link from the row's custom_content_facebook (or post_content)"
          );
        } catch (e) {
          throw new Error(`Row ${i + 1}: ${(e as Error).message}`);
        }
      });
      const form = new FormData();
      form.append("file", new Blob([csv], { type: "text/csv" }), args.csvPath ? basename(args.csvPath) : "posts.csv");
      return zernioMultipart("/v1/posts/bulk-upload", form, { dryRun: args.dryRun });
    },
  },
  {
    name: "zernio_edit_published_post",
    description:
      "Edit the TEXT of an already-published post. Media cannot be changed on any platform. Supported on twitter (X Premium only, within 1 hour, max 5 edits, no threads; X returns a new post id), discord, facebook (only posts created through Zernio), reddit (self-post body only, never the title), linkedin (3,000 chars), telegram (4,096 chars; caption only on media posts, 1,024 chars), pinterest (description only, 800 chars; Pinterest's endpoint is in closed beta and may refuse), googlebusiness (summary text only), youtube (description only; title and tags go through zernio_update_post_metadata) and slack (4,000 chars). When the post went to several accounts on the same platform, pass accountId or the API returns 409.",
    inputSchema: z.object({
      postId: z.string().describe("The published post ID to edit"),
      platform: z
        .enum(["twitter", "discord", "facebook", "reddit", "linkedin", "telegram", "pinterest", "googlebusiness", "youtube", "slack"])
        .describe("The platform whose copy of the post to edit"),
      content: z.string().describe("The new post text"),
      accountId: z
        .string()
        .optional()
        .describe("Which account's copy to edit, required when the post was published to several accounts on the same platform"),
    }),
    handler: async (args: { postId: string; platform: string; content: string; accountId?: string }) => {
      return zernioRequest("POST", apiPath`/v1/posts/${args.postId}/edit`, {
        platform: args.platform,
        content: args.content,
        ...(args.accountId !== undefined ? { accountId: args.accountId } : {}),
      });
    },
  },
  {
    name: "zernio_unpublish_post",
    description: "Unpublish a published post: this deletes it on the platform, every item of a thread included, and on YouTube permanently. Zernio keeps its own record as cancelled. Not supported on Instagram, TikTok or Snapchat.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to unpublish"),
      platform: z.string().describe("The platform to unpublish from (e.g. facebook, twitter, linkedin, youtube)"),
    }),
    handler: async (args: { postId: string; platform: string }) => {
      return zernioRequest("POST", apiPath`/v1/posts/${args.postId}/unpublish`, { platform: args.platform });
    },
  },
  {
    name: "zernio_update_post_metadata",
    description:
      "Change the details of a video already published on YouTube (title, description, tags, privacy, thumbnail and more), or the cover of one on Facebook, without uploading it again. Give at least one field to change. Facebook takes thumbnailUrl only.",
    inputSchema: z.object({
      postId: z.string().describe("The Zernio ID of the published post"),
      platform: z.enum(["youtube", "facebook"]).describe("The platform whose copy to change"),
      accountId: z.string().optional().describe("Which account's copy to change. Required when the post went to several accounts on the platform"),
      title: z.string().max(100).optional().describe("New video title (up to 100 characters)"),
      description: z.string().optional().describe("New video description"),
      tags: z.array(z.string()).optional().describe("New video tags (up to 500 characters together)"),
      categoryId: z.string().optional().describe("YouTube video category ID"),
      privacyStatus: z.enum(["public", "private", "unlisted"]).optional().describe("Who can see the video"),
      thumbnailUrl: z.string().optional().describe("Public URL of the new thumbnail or cover image"),
      madeForKids: z.boolean().optional().describe("true for content directed at children (restricts comments and ads)"),
      playlistId: z.string().optional().describe("A playlist of the channel to add the video to"),
    }),
    handler: async (args: {
      postId: string;
      platform: "youtube" | "facebook";
      accountId?: string;
      title?: string;
      description?: string;
      tags?: string[];
      categoryId?: string;
      privacyStatus?: "public" | "private" | "unlisted";
      thumbnailUrl?: string;
      madeForKids?: boolean;
      playlistId?: string;
    }) => {
      const { postId, ...body } = args;
      return zernioRequest("POST", apiPath`/v1/posts/${postId}/update-metadata`, body);
    },
  },
  {
    name: "zernio_get_post_logs",
    description: "Get the activity logs for a specific post -- publishing attempts, edits, approval changes, etc.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID to get logs for"),
      limit: z.number().optional().describe("Max log entries to return"),
    }),
    handler: async (args: { postId: string; limit?: number }) => {
      return zernioRequest("GET", apiPath`/v1/posts/${args.postId}/logs`, undefined, { limit: args.limit });
    },
  },
  {
    name: "zernio_get_publishing_logs",
    description: "Get publishing logs across all posts. Zernio keeps logs for 90 days.",
    inputSchema: z.object({
      since: z.string().optional().describe("Start of the range (ISO 8601)"),
      until: z.string().optional().describe("End of the range (ISO 8601)"),
      limit: z.number().int().min(1).max(100).optional().describe("Max log entries to return (up to 100)"),
    }),
    handler: async (args: { since?: string; until?: string; limit?: number }) => {
      return zernioRequest("GET", "/v1/logs", undefined, {
        type: "publishing",
        // from only narrows the days window, so ask for the widest one.
        days: args.since ? 90 : undefined,
        from: args.since,
        to: args.until,
        limit: args.limit,
      });
    },
  },
  {
    name: "zernio_upload_media_direct",
    description:
      "Upload a local file to Zernio's temporary media storage (for use as inbox message attachments). Reads the file from disk and uploads via multipart/form-data. Files auto-delete after 7 days. Max 25MB.",
    inputSchema: z.object({
      filePath: z.string().describe("Absolute path to the local file to upload (max 25MB)"),
      contentType: z.string().optional().describe("Override MIME type (auto-detected from extension if omitted)"),
    }),
    handler: async (args: { filePath: string; contentType?: string }) => {
      const ext = extname(args.filePath).toLowerCase();
      const detectedType = args.contentType || MIME_TYPES[ext];
      if (!detectedType) {
        throw new Error(`Unsupported file type: ${ext}. Supported: ${Object.keys(MIME_TYPES).join(", ")}`);
      }

      const fileBuffer = readFileSync(args.filePath);
      const filename = basename(args.filePath);
      const blob = new Blob([fileBuffer], { type: detectedType });

      const formData = new FormData();
      formData.append("file", blob, filename);
      if (args.contentType) {
        formData.append("contentType", args.contentType);
      }

      const key = process.env.ZERNIO_API_KEY;
      if (!key) throw new Error("ZERNIO_API_KEY environment variable is not set");

      const res = await fetch("https://zernio.com/api/v1/media/upload-direct", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}` },
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Zernio API error ${res.status}: ${text}`);
      }

      return res.json();
    },
  },
  {
    name: "zernio_upload_media_from_file",
    description:
      "Upload a local image or video file to Zernio by reading it from disk. Use this when you have a local file path instead of a public URL. The MCP server reads the file, gets a presigned upload URL from Zernio, uploads the file, and returns the publicUrl to use in posts. Supports jpg, jpeg, png, gif, webp, mp4, mov, avi, webm, pdf.",
    inputSchema: z.object({
      filePath: z.string().describe("Absolute path to the local image or video file (e.g. /home/user/photos/banner.jpg, C:\\Users\\me\\image.png)"),
      type: z.string().optional().describe("Media type: image, video, gif, or document (auto-detected from file extension if omitted)"),
      altText: z.string().optional().describe("Alt text for accessibility"),
    }),
    handler: async (args: { filePath: string; type?: string; altText?: string }) => {
      const ext = extname(args.filePath).toLowerCase();
      const contentType = MIME_TYPES[ext];
      if (!contentType) {
        throw new Error(`Unsupported file type: ${ext}. Supported: ${Object.keys(MIME_TYPES).join(", ")}`);
      }

      const fileBuffer = readFileSync(args.filePath);
      const filename = basename(args.filePath);
      const fileSize = fileBuffer.byteLength;

      // Step 1: Get a presigned upload URL from Zernio
      const presigned = await zernioRequest<{ uploadUrl: string; publicUrl: string; key: string; type: string }>(
        "POST",
        "/v1/media/presign",
        { filename, contentType, size: fileSize }
      );

      // Step 2: Upload the file to the presigned URL
      const uploadRes = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: fileBuffer,
      });

      if (!uploadRes.ok) {
        const text = await uploadRes.text().catch(() => "");
        throw new Error(`Upload to storage failed (${uploadRes.status}): ${text}`);
      }

      // Return the public URL and metadata — use publicUrl directly in post media
      const mediaType = args.type || presigned.type || (contentType.startsWith("video/") ? "video" : contentType === "application/pdf" ? "document" : "image");
      return {
        publicUrl: presigned.publicUrl,
        key: presigned.key,
        type: mediaType,
        filename,
        contentType,
        size: fileSize,
        altText: args.altText,
      };
    },
  },
];

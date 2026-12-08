import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

export const commentTools = [
  {
    name: "zernio_list_commented_posts",
    description:
      "List posts that have comments across all connected social accounts. Returns posts with comment counts, sorted by latest comment date or by comment count. Use this to see what content is getting engagement.",
    inputSchema: z.object({
      platform: z
        .string()
        .optional()
        .describe(
          "Filter by platform: facebook, instagram, twitter, youtube, tiktok, linkedin, threads, bluesky, reddit"
        ),
      accountId: z.string().optional().describe("Filter by specific account ID"),
      minComments: z
        .number()
        .optional()
        .describe("Only return posts with at least this many comments"),
      since: z
        .string()
        .optional()
        .describe("ISO date string — only return posts with comments since this date"),
      sortBy: z
        .enum(["date", "comments"])
        .optional()
        .describe("Sort key: date (default) or comments (comment count)"),
      limit: z.number().optional().describe("Max number of posts to return (default 20)"),
    }),
    handler: async (args: {
      platform?: string;
      accountId?: string;
      minComments?: number;
      since?: string;
      sortBy?: string;
      limit?: number;
    }) => {
      return zernioRequest("GET", "/v1/inbox/comments", undefined, {
        platform: args.platform,
        accountId: args.accountId,
        minComments: args.minComments,
        since: args.since,
        sortBy: args.sortBy,
        limit: args.limit,
      });
    },
  },
  {
    name: "zernio_get_post_comments",
    description:
      "Get one page of comments on a post, with replies, author names, timestamps and the comment IDs needed to reply or moderate. Pages hold up to `limit` comments (default 25, max 100). When the result has `pagination.hasMore: true`, call again with `cursor` set to `pagination.cursor` until it is false; a missing cursor means the last page.",
    inputSchema: z.object({
      postId: z.string().describe("The platform post ID (from zernio_list_commented_posts)"),
      accountId: z.string().describe("The Zernio account ID that owns the post"),
      limit: z.number().int().min(1).max(100).optional().describe("Comments per page, 1-100 (default 25)"),
      cursor: z
        .string()
        .optional()
        .describe("`pagination.cursor` from the previous page, passed back verbatim"),
      commentId: z
        .string()
        .optional()
        .describe("Facebook, Instagram, Reddit, TikTok: get the replies to this comment instead of top-level comments"),
      subreddit: z.string().optional().describe("Reddit only: subreddit name"),
      view: z
        .enum(["full", "summary"])
        .optional()
        .describe("summary: lighter comments, at most 3 nested replies each (repliesHasMore marks more; fetch them with commentId). Default full"),
    }),
    handler: async (args: {
      postId: string;
      accountId: string;
      limit?: number;
      cursor?: string;
      commentId?: string;
      subreddit?: string;
      view?: "full" | "summary";
    }) => {
      const { postId, ...query } = args;
      return zernioRequest("GET", apiPath`/v1/inbox/comments/${postId}`, undefined, query);
    },
  },
  {
    name: "zernio_reply_to_comment",
    description:
      "Reply to a comment on a social media post. Works across Facebook, Instagram, YouTube, TikTok, LinkedIn, Twitter, and more.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to (Facebook: {pageId}_{postId})"),
      commentId: z.string().describe("The comment ID to reply to"),
      message: z.string().describe("The reply text"),
      accountId: z.string().describe("The Zernio account ID to reply from"),
    }),
    handler: async (args: { postId: string; commentId: string; message: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/comments/${args.postId}`, {
        accountId: args.accountId,
        commentId: args.commentId,
        message: args.message,
      });
    },
  },
  {
    name: "zernio_private_reply_to_comment",
    description:
      "Send a private/direct message reply to someone who commented on a post. Useful for handling sensitive customer issues privately instead of publicly.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to"),
      commentId: z.string().describe("The comment ID to privately reply to"),
      message: z.string().describe("The private message text"),
      accountId: z.string().describe("The Zernio account ID to send from"),
    }),
    handler: async (args: { postId: string; commentId: string; message: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/comments/${args.postId}/${args.commentId}/private-reply`, {
        message: args.message,
        accountId: args.accountId,
      });
    },
  },
  {
    name: "zernio_like_comment",
    description:
      "Like or react to a comment on a post.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to"),
      commentId: z.string().describe("The comment ID to like"),
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { postId: string; commentId: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/comments/${args.postId}/${args.commentId}/like`, {
        accountId: args.accountId,
      });
    },
  },
  {
    name: "zernio_hide_comment",
    description:
      "Hide a comment from public view on a post. The comment is not deleted but hidden from other users.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to"),
      commentId: z.string().describe("The comment ID to hide"),
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { postId: string; commentId: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/comments/${args.postId}/${args.commentId}/hide`, {
        accountId: args.accountId,
      });
    },
  },
  {
    name: "zernio_delete_comment",
    description:
      "Permanently delete a comment from a post. Use with caution — this cannot be undone.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to"),
      commentId: z.string().describe("The comment ID to delete"),
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { postId: string; commentId: string; accountId: string }) => {
      // The API takes accountId and commentId as query parameters on DELETE, not a body.
      return zernioRequest("DELETE", apiPath`/v1/inbox/comments/${args.postId}`, undefined, {
        accountId: args.accountId,
        commentId: args.commentId,
      });
    },
  },
  {
    name: "zernio_unhide_comment",
    description:
      "Unhide a previously hidden comment to make it publicly visible again on a post.",
    inputSchema: z.object({
      postId: z.string().describe("The post ID the comment belongs to"),
      commentId: z.string().describe("The comment ID to unhide"),
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { postId: string; commentId: string; accountId: string }) => {
      // The API takes accountId as a query parameter on DELETE, not a body.
      return zernioRequest("DELETE", apiPath`/v1/inbox/comments/${args.postId}/${args.commentId}/hide`, undefined, {
        accountId: args.accountId,
      });
    },
  },
];

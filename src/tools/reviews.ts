import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

export const reviewTools = [
  {
    name: "zernio_list_reviews",
    description:
      "List customer reviews from connected Google Business Profile and Facebook accounts. Returns reviewer name, rating, review text, date, and review ID needed to reply. The API has no date filter: for the latest reviews, sort by date.",
    inputSchema: z.object({
      profileId: z.string().optional().describe("Only this profile's accounts"),
      accountId: z.string().optional().describe("Filter by account ID, or several separated by commas"),
      platform: z.enum(["facebook", "googlebusiness"]).optional().describe("Filter by platform"),
      minRating: z
        .number()
        .int()
        .min(1)
        .max(5)
        .optional()
        .describe("Only reviews with this star rating or higher. Leaves out reviews without stars (Facebook recommendations)"),
      maxRating: z
        .number()
        .int()
        .min(1)
        .max(5)
        .optional()
        .describe("Only reviews with this star rating or lower. Leaves out reviews without stars"),
      hasReply: z.boolean().optional().describe("true: only answered reviews. false: only unanswered ones"),
      sortBy: z
        .enum(["date", "rating"])
        .optional()
        .describe("Sort key: date (default) or rating"),
      sortOrder: z.enum(["asc", "desc"]).optional().describe("Sort order"),
      limit: z.number().int().min(1).max(50).optional().describe("Max reviews to return (up to 50)"),
      cursor: z.string().optional().describe("Next page: pagination.nextCursor of the previous answer, with the same sortBy and sortOrder"),
    }),
    handler: async (args: {
      profileId?: string;
      accountId?: string;
      platform?: "facebook" | "googlebusiness";
      minRating?: number;
      maxRating?: number;
      hasReply?: boolean;
      sortBy?: "date" | "rating";
      sortOrder?: "asc" | "desc";
      limit?: number;
      cursor?: string;
    }) => {
      return zernioRequest("GET", "/v1/inbox/reviews", undefined, {
        profileId: args.profileId,
        accountId: args.accountId,
        platform: args.platform,
        minRating: args.minRating,
        maxRating: args.maxRating,
        hasReply: args.hasReply,
        sortBy: args.sortBy,
        sortOrder: args.sortOrder,
        limit: args.limit,
        cursor: args.cursor,
      });
    },
  },
  {
    name: "zernio_reply_to_review",
    description:
      "Reply to a customer review (e.g. on Google Business Profile). The reply will be publicly visible.",
    inputSchema: z.object({
      reviewId: z.string().describe("The review ID to reply to"),
      accountId: z.string().describe("The Zernio account ID to reply from"),
      message: z.string().describe("Your reply text"),
    }),
    handler: async (args: { reviewId: string; accountId: string; message: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/reviews/${args.reviewId}/reply`, {
        accountId: args.accountId,
        message: args.message,
      });
    },
  },
  {
    name: "zernio_delete_review_reply",
    description:
      "Delete your existing reply to a review. Use this if you want to revise or remove a previously submitted reply.",
    inputSchema: z.object({
      reviewId: z.string().describe("The review ID whose reply should be deleted"),
      accountId: z.string().describe("The Zernio account ID"),
    }),
    handler: async (args: { reviewId: string; accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/inbox/reviews/${args.reviewId}/reply`, {
        accountId: args.accountId,
      });
    },
  },
];

import { z } from "zod";
import { zernioRequest } from "../client.js";
import { REDDIT_DISABLED } from "./validation.js";

export const redditTools = [
  {
    name: "zernio_search_reddit",
    description: `Search Reddit for posts matching a query, optionally within a specific subreddit. ${REDDIT_DISABLED}`,
    inputSchema: z.object({
      accountId: z.string().describe("The Reddit account ID"),
      query: z.string().describe("Search query string"),
      subreddit: z.string().optional().describe("Subreddit to search within (without r/)"),
      limit: z.number().int().min(1).max(100).optional().describe("Max results to return (up to 100)"),
    }),
    handler: async (args: { accountId: string; query: string; subreddit?: string; limit?: number }) => {
      return zernioRequest("GET", "/v1/reddit/search", undefined, {
        accountId: args.accountId,
        q: args.query,
        subreddit: args.subreddit,
        limit: args.limit,
      });
    },
  },
  {
    name: "zernio_get_reddit_feed",
    description: `Get the post feed from a specific subreddit. ${REDDIT_DISABLED}`,
    inputSchema: z.object({
      accountId: z.string().describe("The Reddit account ID"),
      subreddit: z.string().describe("Subreddit to get the feed from (without r/)"),
      limit: z.number().int().min(1).max(100).optional().describe("Max posts to return (up to 100)"),
      after: z.string().optional().describe("Pagination cursor for the next page of results"),
    }),
    handler: async (args: { accountId: string; subreddit: string; limit?: number; after?: string }) => {
      return zernioRequest("GET", "/v1/reddit/feed", undefined, {
        accountId: args.accountId,
        subreddit: args.subreddit,
        limit: args.limit,
        after: args.after,
      });
    },
  },
];

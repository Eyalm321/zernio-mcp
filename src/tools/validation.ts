import { z } from "zod";
import { zernioRequest } from "../client.js";

export const REDDIT_DISABLED =
  "Reddit blocks third-party apps for now, so Zernio answers 503 PLATFORM_DISABLED until Reddit restores access.";

export const validatePostInput = z.object({
  content: z.string().optional().describe("The post text"),
  platforms: z
    .array(
      z.object({
        platform: z.string().describe("facebook, instagram, twitter, linkedin, tiktok, etc."),
        accountId: z.string().optional().describe("The account to check against. On twitter it picks the 280 or the X Premium character limit"),
        customContent: z.string().optional().describe("Platform-specific text override"),
      })
    )
    .min(1)
    .describe("Target platforms"),
  mediaItems: z
    .array(
      z.object({
        type: z.enum(["image", "video", "gif", "document"]).describe("Media type"),
        url: z.string().describe("Public URL of the file"),
      })
    )
    .optional()
    .describe("Media of the post"),
});

export async function validatePost(args: z.infer<typeof validatePostInput>) {
  return zernioRequest("POST", "/v1/tools/validate/post", {
    content: args.content,
    platforms: args.platforms,
    mediaItems: args.mediaItems,
  });
}

export const validationTools = [
  {
    name: "zernio_validate_post_length",
    description: "Count a text's characters the way each platform does, and check it against every platform's limit.",
    inputSchema: z.object({
      content: z.string().describe("The post text to check"),
    }),
    handler: async (args: { content: string }) => {
      return zernioRequest("POST", "/v1/tools/validate/post-length", { text: args.content });
    },
  },
  {
    name: "zernio_validate_post",
    description:
      "Check a post against each target platform's rules without publishing it: character and hashtag limits, required media, thread format. It does not check the accounts themselves.",
    inputSchema: validatePostInput,
    handler: validatePost,
  },
  {
    name: "zernio_validate_media",
    description:
      "Check that a media URL is reachable and holds a real image, video or PDF, and compare its size with each platform's limit.",
    inputSchema: z.object({
      url: z.string().describe("Public URL of the media file"),
    }),
    handler: async (args: { url: string }) => {
      return zernioRequest("POST", "/v1/tools/validate/media", { url: args.url });
    },
  },
  {
    name: "zernio_validate_subreddit",
    description: `Check that a subreddit exists and get its basic info (title, subscribers, allowed post types). ${REDDIT_DISABLED}`,
    inputSchema: z.object({
      subreddit: z.string().describe("The subreddit name, with or without r/"),
      accountId: z.string().optional().describe("A Reddit account ID to look it up with (more reliable)"),
    }),
    handler: async (args: { subreddit: string; accountId?: string }) => {
      return zernioRequest("GET", "/v1/tools/validate/subreddit", undefined, {
        name: args.subreddit,
        accountId: args.accountId,
      });
    },
  },
];

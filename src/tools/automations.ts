import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

// /v1/automations is another product of the API (workflows): comment automations live under /v1/comment-automations.
const MATCH_MODES = ["exact", "contains", "word"] as const;
const LOG_STATUSES = ["pending", "sent", "failed", "skipped", "gated"] as const;

const matchMode = z
  .enum(MATCH_MODES)
  .optional()
  .describe("How a keyword is compared: contains (default, also inside another word), word (as a word of its own) or exact (the whole comment)");

type Settings = {
  name?: string;
  keywords?: string[];
  matchMode?: (typeof MATCH_MODES)[number];
  platformPostId?: string;
  dmMessage?: string;
  commentReply?: string;
  isActive?: boolean;
};

const settings = (args: Settings) => ({
  name: args.name,
  keywords: args.keywords,
  matchMode: args.matchMode,
  platformPostId: args.platformPostId,
  dmMessage: args.dmMessage,
  commentReply: args.commentReply,
  isActive: args.isActive,
});

export const automationTools = [
  {
    name: "zernio_list_automations",
    description: "List the comment automations (rules that answer comments with a DM or a public reply) with their stats.",
    inputSchema: z.object({
      profileId: z.string().optional().describe("Only this profile's automations. Default: every profile"),
    }),
    handler: async (args: { profileId?: string }) => {
      return zernioRequest("GET", "/v1/comment-automations", undefined, { profileId: args.profileId });
    },
  },
  {
    name: "zernio_get_automation",
    description: "Get a comment automation: its settings, stats and recent trigger logs.",
    inputSchema: z.object({
      automationId: z.string().describe("The automation ID"),
    }),
    handler: async (args: { automationId: string }) => {
      return zernioRequest("GET", apiPath`/v1/comment-automations/${args.automationId}`);
    },
  },
  {
    name: "zernio_create_automation",
    description:
      "Create a rule that answers comments holding a keyword. On Instagram and Facebook it sends the commenter a DM (dmMessage, required there) and can also reply in public (commentReply). On TikTok, Threads, LinkedIn and YouTube it only replies in public: commentReply is required and dmMessage is refused. X accounts are refused. It answers real people as soon as it is created, unless isActive is false.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile the account belongs to"),
      accountId: z.string().describe("The account whose comments it answers"),
      name: z.string().describe("Automation name"),
      keywords: z.array(z.string()).describe("Keywords that trigger it. An empty list answers every comment"),
      matchMode,
      platformPostId: z.string().min(1).optional().describe("Only comments on this post: the platform's own post ID, not the Zernio one. Default: every post of the account"),
      dmMessage: z.string().optional().describe("DM sent to the commenter (Instagram and Facebook only)"),
      commentReply: z.string().optional().describe("Public reply to the comment"),
      isActive: z.boolean().optional().describe("false creates it paused (default true)"),
    }),
    handler: async (args: Settings & { profileId: string; accountId: string; name: string; keywords: string[] }) => {
      return zernioRequest("POST", "/v1/comment-automations", {
        profileId: args.profileId,
        accountId: args.accountId,
        ...settings(args),
      });
    },
  },
  {
    name: "zernio_update_automation",
    description: "Change a comment automation. Only the fields given change. People already waiting for their DM get the new settings.",
    inputSchema: z.object({
      automationId: z.string().describe("The automation ID to update"),
      name: z.string().optional().describe("New name"),
      keywords: z.array(z.string()).optional().describe("New keywords, replacing the whole list. An empty list answers every comment"),
      matchMode,
      // An empty value would make the automation answer comments on every post, so a slip must not pass.
      platformPostId: z.string().min(1).optional().describe("Bind it to another post: the platform's own post ID. Cannot be empty: for every post, create a new automation without it"),
      dmMessage: z.string().optional().describe("New DM text (Instagram and Facebook only)"),
      commentReply: z.string().optional().describe("New public reply"),
      isActive: z.boolean().optional().describe("false pauses it. true resumes it, for comments posted from then on"),
    }),
    handler: async (args: Settings & { automationId: string }) => {
      return zernioRequest("PATCH", apiPath`/v1/comment-automations/${args.automationId}`, settings(args));
    },
  },
  {
    name: "zernio_delete_automation",
    description: "Delete a comment automation. Its logs are kept. To stop it for a while, use zernio_update_automation with isActive false.",
    inputSchema: z.object({
      automationId: z.string().describe("The automation ID to delete"),
    }),
    handler: async (args: { automationId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/comment-automations/${args.automationId}`);
    },
  },
  {
    name: "zernio_get_automation_logs",
    description: "List the comments that triggered an automation, with the commenter and whether the answer was sent.",
    inputSchema: z.object({
      automationId: z.string().describe("The automation ID"),
      status: z.enum(LOG_STATUSES).optional().describe("Only entries with this result"),
      limit: z.number().int().min(1).max(200).optional().describe("Max log entries to return (up to 200)"),
      skip: z.number().int().min(0).optional().describe("Entries to skip, for the next page"),
    }),
    handler: async (args: { automationId: string; status?: (typeof LOG_STATUSES)[number]; limit?: number; skip?: number }) => {
      return zernioRequest("GET", apiPath`/v1/comment-automations/${args.automationId}/logs`, undefined, {
        status: args.status,
        limit: args.limit,
        skip: args.skip,
      });
    },
  },
];

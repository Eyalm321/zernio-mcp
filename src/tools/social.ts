import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";
import { REDDIT_DISABLED } from "./validation.js";

const SEQUENCE_PLATFORMS = [
  "instagram", "facebook", "telegram", "twitter", "bluesky", "reddit", "whatsapp", "slack", "sms", "rcs", "imessage", "line", "wechat",
] as const;

const sequenceStep = z.object({
  message: z.string().describe("Message content for this step"),
  delayDays: z.number().min(0).describe("Days to wait after previous step before sending (0.5 is 12 hours)"),
});
type SequenceStep = z.infer<typeof sequenceStep>;

// The API counts a step's delay in minutes. It does not say where `order` starts: 0 follows the
// `currentStepIndex` it reports for an enrolled contact.
function apiSteps(steps: SequenceStep[]) {
  return steps.map((step, order) => ({
    order,
    delayMinutes: Math.round(step.delayDays * 24 * 60),
    message: { text: step.message },
  }));
}

// The client leaves out an empty query value, so without this check the request would name no webhook.
function requireWebhookId(webhookId: string): string {
  if (!webhookId) throw new Error("webhookId is required: it names the webhook to change.");
  return webhookId;
}

// Deliveries can hold private messages. The API itself accepts any valid URL.
const webhookUrl = z.string().regex(/^\s*https:\/\//i, "The webhook URL must start with https://");

type Webhook = { secret?: string; customHeaders?: Record<string, string>; [field: string]: unknown };

// The API returns the signing secret to owner and admin keys, and a header value can be a login token. A tool's
// answer goes to the model, so it says only what is set. Without a secret in the answer nothing is said about
// one: the API also leaves it out for other team members.
function withoutSecrets({ secret, customHeaders, ...webhook }: Webhook) {
  return {
    ...webhook,
    ...(secret ? { hasSecret: true } : {}),
    ...(customHeaders ? { customHeaderNames: Object.keys(customHeaders) } : {}),
  };
}

async function changeWebhook(method: "POST" | "PUT", body: Record<string, unknown>) {
  const answer = await zernioRequest<{ webhook?: Webhook }>(method, "/v1/webhooks/settings", body);
  return answer.webhook ? { ...answer, webhook: withoutSecrets(answer.webhook) } : answer;
}

// The API has no endpoint for one tag, only the contact's whole list. An answer without the contact is
// refused: writing a list built from it would drop the tags the contact has.
async function contactTags(contactId: string): Promise<string[]> {
  const { contact } = await zernioRequest<{ contact?: { tags?: string[] } }>("GET", apiPath`/v1/contacts/${contactId}`);
  if (!contact) throw new Error(`Zernio returned no contact for ${contactId}, so its tags were not changed.`);
  return contact.tags ?? [];
}

export const socialTools = [
  // Twitter / X actions
  {
    name: "zernio_twitter_retweet",
    description: "Retweet a tweet from a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID to retweet from"),
      tweetId: z.string().describe("The tweet ID to retweet"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("POST", `/v1/twitter/retweet`, { accountId: args.accountId, tweetId: args.tweetId });
    },
  },
  {
    name: "zernio_twitter_unretweet",
    description: "Undo a retweet from a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID"),
      tweetId: z.string().describe("The tweet ID to un-retweet"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("DELETE", `/v1/twitter/retweet`, undefined, { accountId: args.accountId, tweetId: args.tweetId });
    },
  },
  {
    name: "zernio_twitter_like",
    description: "Like a tweet from a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID to like from"),
      tweetId: z.string().describe("The tweet ID to like"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("POST", apiPath`/v1/inbox/posts/${args.tweetId}/like`, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_twitter_bookmark",
    description: "Bookmark a tweet on a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID"),
      tweetId: z.string().describe("The tweet ID to bookmark"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("POST", `/v1/twitter/bookmark`, { accountId: args.accountId, tweetId: args.tweetId });
    },
  },
  {
    name: "zernio_twitter_remove_bookmark",
    description: "Remove a bookmarked tweet on a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID"),
      tweetId: z.string().describe("The tweet ID to un-bookmark"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("DELETE", `/v1/twitter/bookmark`, undefined, { accountId: args.accountId, tweetId: args.tweetId });
    },
  },
  {
    name: "zernio_twitter_follow",
    description: "Follow a Twitter/X user from a connected account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID to follow from"),
      targetUserId: z.string().describe("The Twitter user ID to follow"),
    }),
    handler: async (args: { accountId: string; targetUserId: string }) => {
      return zernioRequest("POST", `/v1/twitter/follow`, { accountId: args.accountId, targetUserId: args.targetUserId });
    },
  },
  {
    name: "zernio_twitter_unfollow",
    description: "Unfollow a Twitter/X user from a connected account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID"),
      targetUserId: z.string().describe("The Twitter user ID to unfollow"),
    }),
    handler: async (args: { accountId: string; targetUserId: string }) => {
      return zernioRequest("DELETE", `/v1/twitter/follow`, undefined, { accountId: args.accountId, targetUserId: args.targetUserId });
    },
  },
  // Reddit actions
  {
    name: "zernio_reddit_upvote",
    description: `Upvote a Reddit post or comment from a connected Reddit account. Reddit's terms allow votes only as a person's own action: use it only when the user asks for this vote. ${REDDIT_DISABLED}`,
    inputSchema: z.object({
      accountId: z.string().describe("The Reddit account ID"),
      targetId: z.string().describe("The Reddit ID to upvote: t3_... for a post, t1_... for a comment (without a prefix it is read as a post)"),
    }),
    handler: async (args: { accountId: string; targetId: string }) => {
      return zernioRequest("POST", apiPath`/v1/accounts/${args.accountId}/reddit-vote`, { thingId: args.targetId, direction: 1 });
    },
  },
  {
    name: "zernio_reddit_submit_post",
    description: `Publish a new post to a subreddit right away from a connected account. For a flair, media or a schedule, use zernio_create_post. ${REDDIT_DISABLED}`,
    inputSchema: z.object({
      accountId: z.string().describe("The Reddit account ID to post from"),
      subreddit: z.string().describe("The subreddit to post to (without r/)"),
      title: z.string().max(300).describe("The post title (up to 300 characters)"),
      content: z.string().optional().describe("Text content for text posts. Without it the title is sent as the text, which the API requires"),
      url: z.string().optional().describe("URL for link posts"),
    }),
    handler: async (args: { accountId: string; subreddit: string; title: string; content?: string; url?: string }) => {
      return zernioRequest("POST", "/v1/posts", {
        content: args.content || args.title,
        publishNow: true,
        platforms: [
          {
            platform: "reddit",
            accountId: args.accountId,
            platformSpecificData: { subreddit: args.subreddit, title: args.title, url: args.url },
          },
        ],
      });
    },
  },
  // Sequences (drip campaigns / message sequences)
  {
    name: "zernio_list_sequences",
    description: "List all message sequences (drip campaigns) for automated follow-up messaging.",
    inputSchema: z.object({
      profileId: z.string().optional().describe("Filter by profile ID"),
      status: z.enum(["draft", "active", "paused"]).optional().describe("Filter by status"),
      limit: z.number().optional().describe("Max sequences to return"),
      offset: z.number().optional().describe("Number of sequences to skip for pagination"),
    }),
    handler: async (args: { profileId?: string; status?: "draft" | "active" | "paused"; limit?: number; offset?: number }) => {
      return zernioRequest("GET", "/v1/sequences", undefined, {
        profileId: args.profileId,
        status: args.status,
        limit: args.limit,
        skip: args.offset,
      });
    },
  },
  {
    name: "zernio_get_sequence",
    description: "Get details for a specific message sequence including its steps.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID"),
    }),
    handler: async (args: { sequenceId: string }) => {
      return zernioRequest("GET", apiPath`/v1/sequences/${args.sequenceId}`);
    },
  },
  {
    name: "zernio_create_sequence",
    description:
      "Create a new message sequence (drip campaign) with automated follow-up steps. The steps are text messages: a WhatsApp sequence needs message templates, which this tool does not offer.",
    inputSchema: z.object({
      name: z.string().describe("Sequence name"),
      profileId: z.string().describe("The profile ID the sequence belongs to"),
      accountId: z.string().describe("The account ID to send from"),
      platform: z.enum(SEQUENCE_PLATFORMS).describe("The platform of that account"),
      steps: z.array(sequenceStep).describe("The sequence steps in order"),
    }),
    handler: async (args: { name: string; profileId: string; accountId: string; platform: string; steps: SequenceStep[] }) => {
      return zernioRequest("POST", "/v1/sequences", {
        name: args.name,
        profileId: args.profileId,
        accountId: args.accountId,
        platform: args.platform,
        steps: apiSteps(args.steps),
      });
    },
  },
  {
    name: "zernio_enroll_contact_in_sequence",
    description: "Enroll a contact into a message sequence to start receiving automated follow-ups.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID"),
      contactId: z.string().describe("The contact ID to enroll"),
    }),
    handler: async (args: { sequenceId: string; contactId: string }) => {
      return zernioRequest("POST", apiPath`/v1/sequences/${args.sequenceId}/enroll`, { contactIds: [args.contactId] });
    },
  },
  {
    name: "zernio_unenroll_contact_from_sequence",
    description: "Remove a contact from a message sequence to stop their automated follow-ups.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID"),
      contactId: z.string().describe("The contact ID to unenroll"),
    }),
    handler: async (args: { sequenceId: string; contactId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/sequences/${args.sequenceId}/enroll/${args.contactId}`);
    },
  },
  // Webhooks
  {
    name: "zernio_list_webhooks",
    description: "List all configured webhooks for receiving Zernio event notifications. Signing secrets and custom header values are left out.",
    inputSchema: z.object({}),
    handler: async (_args: Record<string, never>) => {
      const answer = await zernioRequest<{ webhooks?: Webhook[] }>("GET", "/v1/webhooks/settings");
      return answer.webhooks ? { ...answer, webhooks: answer.webhooks.map(withoutSecrets) } : answer;
    },
  },
  {
    name: "zernio_create_webhook",
    description: "Create a new webhook to receive real-time event notifications from Zernio.",
    inputSchema: z.object({
      name: z.string().min(1).max(50).describe("A name for the webhook (up to 50 characters)"),
      url: webhookUrl.describe("The HTTPS URL to send webhook events to"),
      events: z.array(z.string()).min(1).describe("Event types to subscribe to (e.g. 'message.received', 'comment.received', 'post.published')"),
      secret: z.string().optional().describe("Secret key for webhook signature verification"),
    }),
    handler: async (args: { name: string; url: string; events: string[]; secret?: string }) => {
      return changeWebhook("POST", {
        name: args.name,
        url: args.url,
        events: args.events,
        secret: args.secret,
      });
    },
  },
  {
    name: "zernio_delete_webhook",
    description: "Delete a webhook subscription.",
    inputSchema: z.object({
      webhookId: z.string().min(1).describe("The webhook ID to delete (see zernio_list_webhooks)"),
    }),
    handler: async (args: { webhookId: string }) => {
      return zernioRequest("DELETE", "/v1/webhooks/settings", undefined, { webhookId: requireWebhookId(args.webhookId) });
    },
  },
  // WhatsApp flows
  {
    name: "zernio_list_whatsapp_flows",
    description: "List all WhatsApp flows for automating WhatsApp Business conversations.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/flows", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_get_whatsapp_flow",
    description: "Get details for a specific WhatsApp flow.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp flow ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { flowId: string; accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/flows/${args.flowId}`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_trigger_whatsapp_flow",
    description: "Trigger a WhatsApp flow for a specific contact.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp flow ID"),
      contactId: z.string().describe("The contact ID to trigger the flow for"),
    }),
    handler: async (args: { flowId: string; contactId: string }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/flows/${args.flowId}/trigger`, { contactId: args.contactId });
    },
  },
  // Tags
  {
    name: "zernio_list_contact_tags",
    description: "List all contact tags used to segment and organize contacts.",
    inputSchema: z.object({}),
    handler: async (_args: Record<string, never>) => {
      const { filters } = await zernioRequest<{ filters?: { tags?: string[] } }>("GET", "/v1/contacts", undefined, { limit: 1 });
      return { tags: filters?.tags ?? [] };
    },
  },
  {
    name: "zernio_add_contact_tag",
    description: "Add a tag to a contact for segmentation. It reads the contact's tags and writes the new list back.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
      tag: z.string().min(1).describe("The tag to add"),
    }),
    handler: async (args: { contactId: string; tag: string }) => {
      const tags = await contactTags(args.contactId);
      if (tags.includes(args.tag)) return { unchanged: true, tags };
      return zernioRequest("PATCH", apiPath`/v1/contacts/${args.contactId}`, { tags: [...tags, args.tag] });
    },
  },
  {
    name: "zernio_remove_contact_tag",
    description: "Remove a tag from a contact. It reads the contact's tags and writes the new list back.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
      tag: z.string().min(1).describe("The tag to remove, spelled exactly as on the contact"),
    }),
    handler: async (args: { contactId: string; tag: string }) => {
      const tags = await contactTags(args.contactId);
      if (!tags.includes(args.tag)) return { unchanged: true, tags };
      return zernioRequest("PATCH", apiPath`/v1/contacts/${args.contactId}`, { tags: tags.filter((t) => t !== args.tag) });
    },
  },
  // Twitter unlike
  {
    name: "zernio_twitter_unlike",
    description: "Unlike a tweet from a connected Twitter/X account.",
    inputSchema: z.object({
      accountId: z.string().describe("The Twitter account ID"),
      tweetId: z.string().describe("The tweet ID to unlike"),
    }),
    handler: async (args: { accountId: string; tweetId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/inbox/posts/${args.tweetId}/like`, undefined, { accountId: args.accountId });
    },
  },
  // Sequence management
  {
    name: "zernio_update_sequence",
    description:
      "Update an existing message sequence's name or steps. The steps can change only while the sequence is a draft or paused. They are text messages, so do not set them on a WhatsApp sequence, whose steps are templates.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID to update"),
      name: z.string().optional().describe("Updated sequence name"),
      steps: z.array(sequenceStep).optional().describe("The full new list of steps: it replaces all current ones"),
    }),
    handler: async (args: { sequenceId: string; name?: string; steps?: SequenceStep[] }) => {
      return zernioRequest("PATCH", apiPath`/v1/sequences/${args.sequenceId}`, {
        name: args.name,
        steps: args.steps && apiSteps(args.steps),
      });
    },
  },
  {
    name: "zernio_delete_sequence",
    description: "Delete a message sequence.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID to delete"),
    }),
    handler: async (args: { sequenceId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/sequences/${args.sequenceId}`);
    },
  },
  {
    name: "zernio_activate_sequence",
    description: "Activate a paused message sequence to resume sending.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID to activate"),
    }),
    handler: async (args: { sequenceId: string }) => {
      return zernioRequest("POST", apiPath`/v1/sequences/${args.sequenceId}/activate`);
    },
  },
  {
    name: "zernio_pause_sequence",
    description: "Pause an active message sequence to stop sending.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID to pause"),
    }),
    handler: async (args: { sequenceId: string }) => {
      return zernioRequest("POST", apiPath`/v1/sequences/${args.sequenceId}/pause`);
    },
  },
  {
    name: "zernio_list_sequence_enrollments",
    description: "List all contacts enrolled in a specific message sequence.",
    inputSchema: z.object({
      sequenceId: z.string().describe("The sequence ID"),
      limit: z.number().optional().describe("Max enrollments to return"),
      offset: z.number().optional().describe("Number of enrollments to skip for pagination"),
    }),
    handler: async (args: { sequenceId: string; limit?: number; offset?: number }) => {
      return zernioRequest("GET", apiPath`/v1/sequences/${args.sequenceId}/enrollments`, undefined, { limit: args.limit, skip: args.offset });
    },
  },
  // Webhook management
  {
    name: "zernio_update_webhook",
    description: "Update one webhook's name, URL, events or secret, or switch it on or off.",
    inputSchema: z.object({
      webhookId: z.string().min(1).describe("The webhook ID to update (see zernio_list_webhooks)"),
      name: z.string().min(1).max(50).optional().describe("Updated name (up to 50 characters)"),
      url: webhookUrl.optional().describe("Updated webhook URL (HTTPS)"),
      events: z.array(z.string()).min(1).optional().describe("Updated list of event types to subscribe to"),
      secret: z.string().optional().describe("Updated secret key for signature verification"),
      isActive: z.boolean().optional().describe("Switch delivery on or off"),
    }),
    handler: async (args: { webhookId: string; name?: string; url?: string; events?: string[]; secret?: string; isActive?: boolean }) => {
      return changeWebhook("PUT", {
        webhookId: requireWebhookId(args.webhookId),
        name: args.name,
        url: args.url,
        events: args.events,
        secret: args.secret,
        isActive: args.isActive,
      });
    },
  },
  {
    name: "zernio_test_webhook",
    description: "Send a test event to one webhook's endpoint to verify it is working.",
    inputSchema: z.object({
      webhookId: z.string().min(1).describe("The webhook ID to test (see zernio_list_webhooks)"),
      event: z.string().optional().describe("Send a sample of this event type instead of the plain test event (e.g. 'message.received')"),
    }),
    handler: async (args: { webhookId: string; event?: string }) => {
      return zernioRequest("POST", "/v1/webhooks/test", { webhookId: args.webhookId, event: args.event });
    },
  },
  {
    name: "zernio_get_webhook_logs",
    description: "Get delivery logs for webhooks -- see which events were sent and their response status.",
    inputSchema: z.object({
      limit: z.number().max(100).optional().describe("Max log entries to return (up to 100)"),
      offset: z.number().optional().describe("Number of entries to skip for pagination"),
      status: z.enum(["success", "failed"]).optional().describe("Filter by delivery outcome"),
      webhookId: z.string().optional().describe("Filter by webhook ID"),
    }),
    handler: async (args: { limit?: number; offset?: number; status?: "success" | "failed"; webhookId?: string }) => {
      return zernioRequest("GET", "/v1/webhooks/logs", undefined, {
        limit: args.limit,
        skip: args.offset,
        status: args.status,
        webhookId: args.webhookId,
      });
    },
  },
  // Connection logs
  {
    name: "zernio_get_connection_logs",
    description: "Get logs for social account connections and disconnections.",
    inputSchema: z.object({
      limit: z.number().optional().describe("Max log entries to return"),
      offset: z.number().optional().describe("Number of entries to skip for pagination"),
      since: z.string().optional().describe("Start date filter (ISO format)"),
    }),
    handler: async (args: { limit?: number; offset?: number; since?: string }) => {
      return zernioRequest("GET", "/v1/connections/logs", undefined, { limit: args.limit, offset: args.offset, since: args.since });
    },
  },
];

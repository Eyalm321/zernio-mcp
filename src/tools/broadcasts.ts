import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

const BROADCAST_STATUSES = ["draft", "scheduled", "sending", "completed", "failed", "cancelled"] as const;
const RECIPIENT_STATUSES = ["pending", "sent", "delivered", "read", "failed"] as const;

// The API also takes whatsapp here, but only with a message template, which this tool does not offer.
const TEXT_PLATFORMS = ["instagram", "facebook", "telegram", "twitter", "bluesky", "reddit", "sms", "slack", "imessage", "line"] as const;

export const broadcastTools = [
  {
    name: "zernio_list_broadcasts",
    description: "List all broadcasts (one message sent to many contacts) with their delivery stats.",
    inputSchema: z.object({
      profileId: z.string().optional().describe("Only this profile's broadcasts. Default: every profile"),
      status: z.enum(BROADCAST_STATUSES).optional().describe("Filter by status"),
      platform: z.string().optional().describe("Filter by platform, e.g. instagram, whatsapp, sms"),
      limit: z.number().optional().describe("Max broadcasts to return (default 50)"),
      skip: z.number().int().min(0).optional().describe("Broadcasts to skip, for the next page"),
    }),
    handler: async (args: {
      profileId?: string;
      status?: (typeof BROADCAST_STATUSES)[number];
      platform?: string;
      limit?: number;
      skip?: number;
    }) => {
      return zernioRequest("GET", "/v1/broadcasts", undefined, {
        profileId: args.profileId,
        status: args.status,
        platform: args.platform,
        limit: args.limit,
        skip: args.skip,
      });
    },
  },
  {
    name: "zernio_get_broadcast",
    description: "Get details for a specific broadcast.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID"),
    }),
    handler: async (args: { broadcastId: string }) => {
      return zernioRequest("GET", apiPath`/v1/broadcasts/${args.broadcastId}`);
    },
  },
  {
    name: "zernio_create_broadcast",
    description:
      "Create a broadcast as a draft: a text message to many contacts. It has no recipients yet, and the API refuses to send it without them: add them with zernio_add_broadcast_recipients. tags and isSubscribed set the segment they can be filled from. WhatsApp needs a message template and is not offered here.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile the account belongs to"),
      accountId: z.string().describe("The connected account to send from"),
      platform: z.enum(TEXT_PLATFORMS).describe("The platform of that account"),
      name: z.string().describe("Broadcast name"),
      message: z.string().describe("The text to send"),
      tags: z.array(z.string()).optional().describe("Segment: contacts with these tags"),
      isSubscribed: z.boolean().optional().describe("Segment: contacts who are (true) or are not (false) subscribed"),
    }),
    handler: async (args: {
      profileId: string;
      accountId: string;
      platform: (typeof TEXT_PLATFORMS)[number];
      name: string;
      message: string;
      tags?: string[];
      isSubscribed?: boolean;
    }) => {
      const segment = args.tags !== undefined || args.isSubscribed !== undefined;
      return zernioRequest("POST", "/v1/broadcasts", {
        profileId: args.profileId,
        accountId: args.accountId,
        platform: args.platform,
        name: args.name,
        message: { text: args.message },
        segmentFilters: segment ? { tags: args.tags, isSubscribed: args.isSubscribed } : undefined,
      });
    },
  },
  {
    name: "zernio_add_broadcast_recipients",
    description:
      "Add recipients to a broadcast; it does not send. Use it on a draft: on a broadcast that is already scheduled, the people added may get the message at its time with no further step. Give contactIds, phones, useSegment, or more than one of them. Returns how many were added and how many were skipped (duplicates, or contacts without the channel). Check the list with zernio_get_broadcast_recipients before sending.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID"),
      contactIds: z.array(z.string()).min(1).optional().describe("Zernio contact IDs, from zernio_list_contacts. The API refuses a platform's own ID, such as a WhatsApp wa_id"),
      phones: z.array(z.string()).min(1).optional().describe("Phone numbers, at most 20,000 in one call. The API creates a contact for each one that has none. Only people who agreed to get messages from this account"),
      useSegment: z.boolean().optional().describe("true: add the contacts that match the segment set when the broadcast was created. Set one first: without it this may add every contact. Set isSubscribed: true there to leave out people who unsubscribed"),
    }),
    handler: async (args: { broadcastId: string; contactIds?: string[]; phones?: string[]; useSegment?: boolean }) => {
      if (!args.contactIds?.length && !args.phones?.length && !args.useSegment) {
        throw new Error("Give contactIds, phones or useSegment: true.");
      }
      return zernioRequest("POST", apiPath`/v1/broadcasts/${args.broadcastId}/recipients`, {
        contactIds: args.contactIds,
        phones: args.phones,
        useSegment: args.useSegment,
      });
    },
  },
  {
    name: "zernio_schedule_broadcast",
    description:
      "Schedule a broadcast to be sent at a specific date and time. It goes out by itself at that time; zernio_cancel_broadcast stops only what is not sent yet. Check the message and the whole recipient list and get the user's OK first.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID to schedule"),
      scheduledAt: z.string().describe("ISO datetime string for when to send the broadcast"),
    }),
    handler: async (args: { broadcastId: string; scheduledAt: string }) => {
      return zernioRequest("POST", apiPath`/v1/broadcasts/${args.broadcastId}/schedule`, {
        scheduledAt: args.scheduledAt,
      });
    },
  },
  {
    name: "zernio_send_broadcast",
    description:
      "Send a draft broadcast to all its recipients now. This cannot be undone. First check the message and the whole recipient list, and get the user's OK for both. The API refuses a broadcast without recipients.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID to send now"),
    }),
    handler: async (args: { broadcastId: string }) => {
      return zernioRequest("POST", apiPath`/v1/broadcasts/${args.broadcastId}/send`);
    },
  },
  {
    name: "zernio_cancel_broadcast",
    description: "Cancel a broadcast that is scheduled or being sent. Messages already sent stay sent.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID to cancel"),
    }),
    handler: async (args: { broadcastId: string }) => {
      return zernioRequest("POST", apiPath`/v1/broadcasts/${args.broadcastId}/cancel`);
    },
  },
  {
    name: "zernio_get_broadcast_recipients",
    description:
      "Get the recipients of a broadcast, each with its delivery status, one page at a time (50 unless you set limit). While pagination.hasMore is true there are more: call again with a higher skip. summary.total is the number of all recipients, whatever the page or status filter.",
    inputSchema: z.object({
      broadcastId: z.string().describe("The broadcast ID"),
      status: z.enum(RECIPIENT_STATUSES).optional().describe("Only recipients with this delivery status"),
      limit: z.number().optional().describe("Max recipients to return (default 50)"),
      skip: z.number().int().min(0).optional().describe("Recipients to skip, for the next page"),
    }),
    handler: async (args: {
      broadcastId: string;
      status?: (typeof RECIPIENT_STATUSES)[number];
      limit?: number;
      skip?: number;
    }) => {
      return zernioRequest("GET", apiPath`/v1/broadcasts/${args.broadcastId}/recipients`, undefined, {
        status: args.status,
        limit: args.limit,
        skip: args.skip,
      });
    },
  },
];

import { z } from "zod";
import { zernioRequest } from "../client.js";

const profileId = z.string().min(1).describe("The profile the queue belongs to (see zernio_list_profiles)");
const optionalQueueId = z.string().optional().describe("A queue ID. Default: the profile's default queue");
const slots = z
  .array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6).describe("Day of the week: 0 = Sunday, 6 = Saturday"),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).describe("Time of day, 24-hour HH:mm, e.g. 09:30"),
    })
  )
  .describe("Weekly posting times");
const timezone = z.string().describe("IANA timezone of the slot times, e.g. America/New_York");

type Slot = { dayOfWeek: number; time: string };

// Without a queueId the API deletes every queue of the profile, and an update rewrites the default queue.
function requireQueueId(queueId: string): string {
  if (!queueId?.trim()) throw new Error("queueId is required: without it the API changes the default queue, or deletes every queue of the profile.");
  return queueId;
}

export const queueTools = [
  {
    name: "zernio_list_queue_slots",
    description:
      "Get a profile's posting queue: its ID, name, timezone and weekly slots. Reads the default queue unless queueId or all is given.",
    inputSchema: z.object({
      profileId,
      queueId: optionalQueueId,
      all: z.boolean().optional().describe("true lists every queue of the profile"),
    }),
    handler: async (args: { profileId: string; queueId?: string; all?: boolean }) => {
      return zernioRequest("GET", "/v1/queue/slots", undefined, {
        profileId: args.profileId,
        queueId: args.queueId,
        all: args.all,
      });
    },
  },
  {
    name: "zernio_create_queue_slot",
    description:
      "Create a posting queue for a profile: a name, a timezone and weekly slots. A profile's first queue becomes its default. To add a slot to an existing queue, use zernio_update_queue_slot.",
    inputSchema: z.object({
      profileId,
      name: z.string().describe("Queue name, e.g. Evening posts"),
      timezone,
      slots,
      active: z.boolean().optional().describe("Whether the queue is active"),
    }),
    handler: async (args: { profileId: string; name: string; timezone: string; slots: Slot[]; active?: boolean }) => {
      return zernioRequest("POST", "/v1/queue/slots", {
        profileId: args.profileId,
        name: args.name,
        timezone: args.timezone,
        slots: args.slots,
        active: args.active,
      });
    },
  },
  {
    name: "zernio_update_queue_slot",
    description:
      "Update one posting queue. slots replaces the queue's whole list, so read it with zernio_list_queue_slots first and send every slot to keep.",
    inputSchema: z.object({
      profileId,
      queueId: z.string().min(1).describe("The queue ID to update (see zernio_list_queue_slots)"),
      timezone,
      slots,
      name: z.string().optional().describe("New queue name"),
      active: z.boolean().optional().describe("Whether the queue is active. The API's default is true: send false to keep a paused queue paused"),
      setAsDefault: z.boolean().optional().describe("true makes this the profile's default queue"),
      reshuffleExisting: z.boolean().optional().describe("true moves the posts already queued to the new slots"),
    }),
    handler: async (args: {
      profileId: string;
      queueId: string;
      timezone: string;
      slots: Slot[];
      name?: string;
      active?: boolean;
      setAsDefault?: boolean;
      reshuffleExisting?: boolean;
    }) => {
      return zernioRequest("PUT", "/v1/queue/slots", {
        profileId: args.profileId,
        queueId: requireQueueId(args.queueId),
        timezone: args.timezone,
        slots: args.slots,
        name: args.name,
        active: args.active,
        setAsDefault: args.setAsDefault,
        reshuffleExisting: args.reshuffleExisting,
      });
    },
  },
  {
    name: "zernio_delete_queue_slot",
    description:
      "Delete one posting queue with all its slots. If it is the default queue, another one becomes the default. To remove a single slot, use zernio_update_queue_slot.",
    inputSchema: z.object({
      profileId,
      queueId: z.string().min(1).describe("The queue ID to delete (see zernio_list_queue_slots)"),
    }),
    handler: async (args: { profileId: string; queueId: string }) => {
      return zernioRequest("DELETE", "/v1/queue/slots", undefined, {
        profileId: args.profileId,
        queueId: requireQueueId(args.queueId),
      });
    },
  },
  {
    name: "zernio_preview_queue",
    description: "List the next posting times of a profile's queue.",
    inputSchema: z.object({
      profileId,
      queueId: optionalQueueId,
      count: z.number().int().min(1).max(100).optional().describe("How many times to return (up to 100)"),
    }),
    handler: async (args: { profileId: string; queueId?: string; count?: number }) => {
      return zernioRequest("GET", "/v1/queue/preview", undefined, {
        profileId: args.profileId,
        queueId: args.queueId,
        count: args.count,
      });
    },
  },
  {
    name: "zernio_get_next_queue_slot",
    description: "Get the next free posting time of a profile's queue.",
    inputSchema: z.object({ profileId, queueId: optionalQueueId }),
    handler: async (args: { profileId: string; queueId?: string }) => {
      return zernioRequest("GET", "/v1/queue/next-slot", undefined, {
        profileId: args.profileId,
        queueId: args.queueId,
      });
    },
  },
];

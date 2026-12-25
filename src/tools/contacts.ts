import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

const CHANNEL_PLATFORMS = [
  "instagram", "facebook", "telegram", "twitter", "bluesky", "reddit", "whatsapp", "slack", "sms", "rcs", "tiktok", "line", "wechat",
] as const;

const FIELD_TYPES = ["text", "number", "date", "boolean", "select"] as const;

export const contactTools = [
  {
    name: "zernio_list_contacts",
    description: "List all contacts in your Zernio CRM with their info and channels.",
    inputSchema: z.object({
      limit: z.number().optional().describe("Max contacts to return"),
      search: z.string().optional().describe("Search by name or email"),
    }),
    handler: async (args: { limit?: number; search?: string }) => {
      return zernioRequest("GET", "/v1/contacts", undefined, { limit: args.limit, search: args.search });
    },
  },
  {
    name: "zernio_get_contact",
    description: "Get details for a specific contact.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
    }),
    handler: async (args: { contactId: string }) => {
      return zernioRequest("GET", apiPath`/v1/contacts/${args.contactId}`);
    },
  },
  {
    name: "zernio_create_contact",
    description:
      "Create a new contact in your Zernio CRM. A phone number or a social handle is a channel of the contact, not a field: give accountId, platform and platformIdentifier together to add one.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the contact belongs to"),
      name: z.string().describe("Contact's full name"),
      email: z.string().optional().describe("Contact's email address"),
      company: z.string().optional().describe("Contact's company"),
      tags: z.array(z.string()).optional().describe("Tags for the contact"),
      notes: z.string().optional().describe("Notes about the contact"),
      accountId: z.string().optional().describe("Channel: the connected account that reaches the contact"),
      platform: z.enum(CHANNEL_PLATFORMS).optional().describe("Channel: the platform of that account"),
      platformIdentifier: z.string().optional().describe("Channel: the contact's ID there, such as the phone number on whatsapp or sms"),
      displayIdentifier: z.string().optional().describe("Channel: a readable form of that ID, such as the handle"),
    }),
    handler: async (args: {
      profileId: string;
      name: string;
      email?: string;
      company?: string;
      tags?: string[];
      notes?: string;
      accountId?: string;
      platform?: string;
      platformIdentifier?: string;
      displayIdentifier?: string;
    }) => {
      const required = [args.accountId, args.platform, args.platformIdentifier];
      const wantsChannel = required.some(Boolean) || Boolean(args.displayIdentifier);
      if (wantsChannel && !required.every(Boolean)) {
        throw new Error("A channel needs accountId, platform and platformIdentifier together: the API refuses a contact with only some of them.");
      }
      return zernioRequest("POST", "/v1/contacts", {
        profileId: args.profileId,
        name: args.name,
        email: args.email,
        company: args.company,
        tags: args.tags,
        notes: args.notes,
        accountId: args.accountId,
        platform: args.platform,
        platformIdentifier: args.platformIdentifier,
        displayIdentifier: args.displayIdentifier,
      });
    },
  },
  {
    name: "zernio_update_contact",
    description: "Update an existing contact's details. A phone number is a channel of the contact and cannot be changed here.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
      name: z.string().optional().describe("Updated name"),
      email: z.string().optional().describe("Updated email"),
      company: z.string().optional().describe("Updated company"),
      notes: z.string().optional().describe("Updated notes"),
    }),
    handler: async (args: { contactId: string; name?: string; email?: string; company?: string; notes?: string }) => {
      return zernioRequest("PATCH", apiPath`/v1/contacts/${args.contactId}`, {
        name: args.name,
        email: args.email,
        company: args.company,
        notes: args.notes,
      });
    },
  },
  {
    name: "zernio_delete_contact",
    description: "Permanently delete a contact from your Zernio CRM, with every channel it has.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID to delete"),
    }),
    handler: async (args: { contactId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/contacts/${args.contactId}`);
    },
  },
  {
    name: "zernio_bulk_create_contacts",
    description:
      "Create up to 1000 contacts at once. A contact that exists already is skipped and gains the new tags. To import phone numbers or handles, give accountId and a platformIdentifier on every contact.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the contacts belong to"),
      accountId: z.string().optional().describe("The connected account that reaches these contacts. Required when they carry a platformIdentifier"),
      contacts: z.array(z.object({
        name: z.string().describe("Contact name"),
        email: z.string().optional().describe("Contact email"),
        company: z.string().optional().describe("Contact company"),
        tags: z.array(z.string()).optional().describe("Tags for the contact"),
        platformIdentifier: z.string().optional().describe("The contact's ID on the account's platform, such as the phone number on whatsapp or sms"),
        displayIdentifier: z.string().optional().describe("A readable form of that ID, such as the handle"),
      })).min(1).max(1000).describe("Array of contacts to create"),
    }),
    handler: async (args: {
      profileId: string;
      accountId?: string;
      contacts: Array<{ name: string; email?: string; company?: string; tags?: string[]; platformIdentifier?: string; displayIdentifier?: string }>;
    }) => {
      if (!args.accountId && args.contacts.some((c) => c.platformIdentifier)) {
        throw new Error("accountId is required when a contact has a platformIdentifier: it names the account that reaches them.");
      }
      return zernioRequest("POST", "/v1/contacts/bulk", {
        profileId: args.profileId,
        accountId: args.accountId,
        contacts: args.contacts,
      });
    },
  },
  {
    name: "zernio_get_contact_channels",
    description: "Get all connected social media channels for a specific contact.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
    }),
    handler: async (args: { contactId: string }) => {
      return zernioRequest("GET", apiPath`/v1/contacts/${args.contactId}/channels`);
    },
  },
  {
    name: "zernio_update_contact_field",
    description: "Update a custom field value for a contact. The value has the field's own type (see zernio_list_custom_fields).",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID"),
      fieldSlug: z.string().describe("The custom field slug/key"),
      value: z
        .union([z.string(), z.number(), z.boolean()])
        .describe("The new value: a number for a number field, true or false for a boolean field, text for the others"),
    }),
    handler: async (args: { contactId: string; fieldSlug: string; value: string | number | boolean }) => {
      return zernioRequest("PUT", apiPath`/v1/contacts/${args.contactId}/fields/${args.fieldSlug}`, { value: args.value });
    },
  },
  {
    name: "zernio_list_custom_fields",
    description: "List all custom contact fields defined in your Zernio account.",
    inputSchema: z.object({}),
    handler: async (_args: Record<string, never>) => {
      return zernioRequest("GET", "/v1/custom-fields");
    },
  },
  {
    name: "zernio_create_custom_field",
    description: "Create a new custom field for contacts.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the field belongs to"),
      name: z.string().describe("Field name"),
      type: z.enum(FIELD_TYPES).describe("Field type"),
      slug: z.string().optional().describe("Field slug/key (auto-generated if not provided)"),
      options: z.array(z.string()).optional().describe("The choices of a select field. Required for that type"),
    }),
    handler: async (args: { profileId: string; name: string; type: (typeof FIELD_TYPES)[number]; slug?: string; options?: string[] }) => {
      if (args.type === "select" && !args.options?.length) {
        throw new Error("options is required for a select field: list its choices.");
      }
      return zernioRequest("POST", "/v1/custom-fields", {
        profileId: args.profileId,
        name: args.name,
        type: args.type,
        slug: args.slug,
        options: args.options,
      });
    },
  },
  {
    name: "zernio_delete_custom_field",
    description: "Delete a custom contact field.",
    inputSchema: z.object({
      fieldId: z.string().describe("The custom field ID to delete"),
    }),
    handler: async (args: { fieldId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/custom-fields/${args.fieldId}`);
    },
  },
];

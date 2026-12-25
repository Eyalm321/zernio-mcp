import { z } from "zod";
import { zernioRequest } from "../client.js";
import { apiPath } from "../path.js";

const PHONE_NUMBER_STATUSES = [
  "provisioning", "verifying", "pending_payment", "pending_regulatory", "regulatory_declined", "active", "suspended", "releasing", "released",
] as const;

const JOIN_APPROVAL_MODES = ["approval_required", "auto_approve"] as const;

const templateText = {
  body: z.string().describe("Template body text. Use {{1}}, {{2}} etc. for variables"),
  bodyExamples: z.array(z.string()).optional().describe("A sample value for each variable of the body, in order. Give them when the body has variables"),
  header: z.string().optional().describe("Header text"),
  headerExample: z.string().optional().describe("A sample value for the header's variable, if it has one"),
  footer: z.string().optional().describe("Footer text"),
};
type TemplateText = { body: string; bodyExamples?: string[]; header?: string; headerExample?: string; footer?: string };

function templateComponents(text: TemplateText): Array<Record<string, unknown>> {
  const components: Array<Record<string, unknown>> = [];
  if (text.header) {
    components.push({
      type: "header",
      format: "text",
      text: text.header,
      ...(text.headerExample ? { example: { header_text: [text.headerExample] } } : {}),
    });
  }
  components.push({
    type: "body",
    text: text.body,
    ...(text.bodyExamples?.length ? { example: { body_text: [text.bodyExamples] } } : {}),
  });
  if (text.footer) components.push({ type: "footer", text: text.footer });
  return components;
}

export const whatsappBusinessTools = [
  {
    name: "zernio_get_whatsapp_business_profile",
    description: "Get the WhatsApp Business profile info (display name, description, website, category, etc.).",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/business-profile", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_update_whatsapp_business_profile",
    description: "Update the WhatsApp Business profile. Only the fields you give change. The display name has its own tool, zernio_set_whatsapp_display_name.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      about: z.string().max(139).optional().describe("Short business description (max 139 characters)"),
      description: z.string().max(512).optional().describe("Full business description (max 512 characters)"),
      websites: z.array(z.string()).max(2).optional().describe("Business website URLs (max 2)"),
      vertical: z.string().optional().describe("Business category, one of Meta's keys (e.g. AUTO, ENTERTAIN, RETAIL, PROF_SERVICES, OTHER)"),
      email: z.string().optional().describe("Business email address"),
      address: z.string().optional().describe("Business address"),
    }),
    handler: async (args: { accountId: string; about?: string; description?: string; websites?: string[]; vertical?: string; email?: string; address?: string }) => {
      return zernioRequest("POST", "/v1/whatsapp/business-profile", {
        accountId: args.accountId,
        about: args.about,
        description: args.description,
        websites: args.websites,
        vertical: args.vertical,
        email: args.email,
        address: args.address,
      });
    },
  },
  {
    name: "zernio_list_whatsapp_templates",
    description: "List all WhatsApp Business message templates (pre-approved templates for sending to users outside the 24-hour window).",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/templates", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_create_whatsapp_template",
    description:
      "Create a new WhatsApp Business message template with a text body, for approval by Meta (up to 24 hours). Meta refuses a text that starts or ends with a variable. Media headers and buttons are not offered here.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      name: z.string().regex(/^[a-z][a-z0-9_]*$/).describe("Template name (lowercase letters, numbers and underscores, starting with a letter)"),
      category: z.enum(["MARKETING", "UTILITY", "AUTHENTICATION"]).describe("Template category"),
      language: z.string().describe("Language code (e.g. 'en_US', 'es')"),
      ...templateText,
    }),
    handler: async (args: { accountId: string; name: string; category: string; language: string } & TemplateText) => {
      return zernioRequest("POST", "/v1/whatsapp/templates", {
        accountId: args.accountId,
        name: args.name,
        category: args.category,
        language: args.language,
        components: templateComponents(args),
      });
    },
  },
  {
    name: "zernio_list_whatsapp_phone_numbers",
    description: "List the WhatsApp phone numbers bought through Zernio, and in `connected` the numbers you brought yourself. Released numbers are left out.",
    inputSchema: z.object({
      profileId: z.string().optional().describe("Filter by profile ID"),
      status: z.enum(PHONE_NUMBER_STATUSES).optional().describe("Filter by status"),
    }),
    handler: async (args: { profileId?: string; status?: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/phone-numbers", undefined, { profileId: args.profileId, status: args.status });
    },
  },
  {
    name: "zernio_purchase_whatsapp_phone_number",
    description:
      "Buy a WhatsApp Business phone number. This spends money: with a payment method on file the number is bought at once and billed every month until it is released. A regulated country answers kyc_required instead.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the number belongs to"),
      country: z.string().length(2).describe("Two-letter country code (e.g. 'US', 'GB'). The price depends on it"),
      phoneNumber: z.string().optional().describe("One exact available number to buy, with country code. Left out, Zernio picks one"),
      purchaseIntentId: z.string().optional().describe("Any unique value. Send the same one when you retry, so the retry cannot buy a second number"),
      allowMultiple: z.boolean().optional().describe("Confirm a second purchase within 10 minutes, which the API refuses otherwise"),
    }),
    handler: async (args: { profileId: string; country: string; phoneNumber?: string; purchaseIntentId?: string; allowMultiple?: boolean }) => {
      return zernioRequest("POST", "/v1/whatsapp/phone-numbers/purchase", {
        profileId: args.profileId,
        country: args.country,
        phoneNumber: args.phoneNumber,
        purchaseIntentId: args.purchaseIntentId,
        allowMultiple: args.allowMultiple,
      });
    },
  },
  {
    name: "zernio_request_whatsapp_verification_code",
    description:
      "Request the code that verifies a WhatsApp number. For a number bought through Zernio give phoneNumberId: Zernio reads the code itself. For your own number that Meta wants verified again give accountId: the code arrives on your phone, and zernio_verify_whatsapp_phone_number takes it (one request per 10 minutes).",
    inputSchema: z.object({
      phoneNumberId: z.string().optional().describe("A number bought through Zernio: its ID from zernio_list_whatsapp_phone_numbers"),
      accountId: z.string().optional().describe("Your own number: the WhatsApp Business account ID"),
      method: z.enum(["sms", "voice"]).optional().describe("Verification method: sms or voice"),
    }),
    handler: async (args: { phoneNumberId?: string; accountId?: string; method?: "sms" | "voice" }) => {
      if (!args.phoneNumberId === !args.accountId) {
        throw new Error("Give either phoneNumberId (a number bought through Zernio) or accountId (your own number).");
      }
      const path = args.phoneNumberId
        ? apiPath`/v1/phone-numbers/${args.phoneNumberId}/whatsapp/request-code`
        : apiPath`/v1/accounts/${args.accountId!}/whatsapp/request-code`;
      return zernioRequest("POST", path, { method: args.method?.toUpperCase() });
    },
  },
  {
    name: "zernio_verify_whatsapp_phone_number",
    description:
      "Verify your own WhatsApp number with the code Meta sent to its phone after zernio_request_whatsapp_verification_code. A number bought through Zernio does not need this.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      code: z.string().describe("The 6-digit verification code received"),
    }),
    handler: async (args: { accountId: string; code: string }) => {
      return zernioRequest("POST", apiPath`/v1/accounts/${args.accountId}/whatsapp/verify-code`, { code: args.code });
    },
  },
  {
    name: "zernio_create_whatsapp_flow",
    description: "Create a new WhatsApp Flow -- an interactive automated conversation experience.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      name: z.string().describe("Flow name"),
      categories: z.array(z.string()).describe("Flow categories (e.g. ['APPOINTMENT_BOOKING', 'LEAD_GENERATION'])"),
    }),
    handler: async (args: { accountId: string; name: string; categories: string[] }) => {
      return zernioRequest("POST", "/v1/whatsapp/flows", {
        accountId: args.accountId,
        name: args.name,
        categories: args.categories,
      });
    },
  },
  {
    name: "zernio_publish_whatsapp_flow",
    description: "Publish a draft WhatsApp Flow to make it live and available to users. Irreversible: the flow and its JSON can no longer be changed, and a change needs a new flow.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID to publish"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { flowId: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/flows/${args.flowId}/publish`, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_upload_whatsapp_flow_json",
    description: "Upload or replace the JSON definition of a WhatsApp Flow that is still a draft. The answer lists Meta's validation errors.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      flowJson: z.string().describe("The flow JSON definition as a string"),
    }),
    handler: async (args: { flowId: string; accountId: string; flowJson: string }) => {
      return zernioRequest("PUT", apiPath`/v1/whatsapp/flows/${args.flowId}/json`, {
        accountId: args.accountId,
        flow_json: args.flowJson,
      });
    },
  },
  {
    name: "zernio_list_whatsapp_groups",
    description: "List all WhatsApp Group chats managed through a connected WhatsApp Business account.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/wa-groups", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_create_whatsapp_group",
    description: "Create a new WhatsApp Group chat. People join through its invite link. Not available on a number that is also used in the WhatsApp Business app.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      subject: z.string().max(128).describe("Group name (max 128 characters)"),
      description: z.string().max(2048).optional().describe("Group description (max 2048 characters)"),
      joinApprovalMode: z.enum(JOIN_APPROVAL_MODES).optional().describe("Whether people who use the invite link need approval"),
    }),
    handler: async (args: { accountId: string; subject: string; description?: string; joinApprovalMode?: string }) => {
      return zernioRequest("POST", "/v1/whatsapp/wa-groups", {
        accountId: args.accountId,
        subject: args.subject,
        description: args.description,
        joinApprovalMode: args.joinApprovalMode,
      });
    },
  },
  {
    name: "zernio_add_whatsapp_group_participants",
    description: "Add participants to an existing WhatsApp Group. A group holds at most 8.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      phoneNumbers: z.array(z.string()).min(1).max(8).describe("Phone numbers to add (with country code, e.g. +1234567890)"),
    }),
    handler: async (args: { groupId: string; accountId: string; phoneNumbers: string[] }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/participants`, { phoneNumbers: args.phoneNumbers }, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_remove_whatsapp_group_participants",
    description: "Remove participants from a WhatsApp Group.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      phoneNumbers: z.array(z.string()).min(1).describe("Phone numbers to remove (with country code)"),
    }),
    handler: async (args: { groupId: string; accountId: string; phoneNumbers: string[] }) => {
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/participants`, { phoneNumbers: args.phoneNumbers }, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_create_whatsapp_group_invite_link",
    description: "Generate a new invite link for a WhatsApp Group. The previous link stops working.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { groupId: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/invite-link`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_list_whatsapp_group_join_requests",
    description: "List pending join requests for a WhatsApp Group.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { groupId: string; accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/join-requests`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_approve_whatsapp_group_join_requests",
    description: "Approve pending join requests for a WhatsApp Group.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      phoneNumbers: z.array(z.string()).min(1).describe("Phone numbers whose requests to approve"),
    }),
    handler: async (args: { groupId: string; accountId: string; phoneNumbers: string[] }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/join-requests`, { phoneNumbers: args.phoneNumbers }, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_get_whatsapp_template",
    description: "Get details for a specific WhatsApp Business message template by name.",
    inputSchema: z.object({
      templateName: z.string().describe("The template name to retrieve"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      language: z.string().optional().describe("Language code of the variant (e.g. 'en_US'). Required when the template has several languages"),
    }),
    handler: async (args: { templateName: string; accountId: string; language?: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/templates/${args.templateName}`, undefined, { accountId: args.accountId, language: args.language });
    },
  },
  {
    name: "zernio_update_whatsapp_template",
    description:
      "Replace the content of a WhatsApp Business message template and send it back to Meta for review. The new content is the whole template: a header or footer you leave out is removed, and so are buttons and media, which are not offered here. An approved template can be edited once per 24 hours.",
    inputSchema: z.object({
      templateName: z.string().describe("The template name to update"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      language: z.string().optional().describe("Language code of the variant (e.g. 'en_US'). Required when the template has several languages"),
      ...templateText,
    }),
    handler: async (args: { templateName: string; accountId: string; language?: string } & TemplateText) => {
      return zernioRequest("PATCH", apiPath`/v1/whatsapp/templates/${args.templateName}`, {
        accountId: args.accountId,
        language: args.language,
        components: templateComponents(args),
      });
    },
  },
  {
    name: "zernio_delete_whatsapp_template",
    description: "Permanently delete one language of a WhatsApp Business message template. For a template in several languages, call it once per language.",
    inputSchema: z.object({
      templateName: z.string().describe("The template name to delete"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      language: z.string().min(1).describe("Language code of the variant to delete (e.g. 'en_US')"),
    }),
    handler: async (args: { templateName: string; accountId: string; language: string }) => {
      // The client leaves an empty value out, and without a language the API deletes every language of the template.
      if (!args.language) throw new Error("language is required: without it the API deletes the template in every language.");
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/templates/${args.templateName}`, undefined, { accountId: args.accountId, language: args.language });
    },
  },
  {
    name: "zernio_get_whatsapp_phone_number",
    description: "Get details for a WhatsApp phone number bought through Zernio.",
    inputSchema: z.object({
      phoneNumberId: z.string().describe("The phone number ID, from zernio_list_whatsapp_phone_numbers"),
    }),
    handler: async (args: { phoneNumberId: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/phone-numbers/${args.phoneNumberId}`);
    },
  },
  {
    name: "zernio_release_whatsapp_phone_number",
    description: "Give up a phone number bought through Zernio: it disconnects the WhatsApp account on it and ends its billing. You may not get the number back.",
    inputSchema: z.object({
      phoneNumberId: z.string().describe("The phone number ID to release, from zernio_list_whatsapp_phone_numbers"),
    }),
    handler: async (args: { phoneNumberId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/phone-numbers/${args.phoneNumberId}`);
    },
  },
  {
    name: "zernio_get_whatsapp_display_name",
    description: "Get the display name of a WhatsApp Business profile.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/business-profile/display-name", undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_set_whatsapp_display_name",
    description: "Set or update the display name of a WhatsApp Business profile.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      displayName: z.string().describe("The new display name for the business profile"),
    }),
    handler: async (args: { accountId: string; displayName: string }) => {
      return zernioRequest("POST", "/v1/whatsapp/business-profile/display-name", {
        accountId: args.accountId,
        displayName: args.displayName,
      });
    },
  },
  {
    name: "zernio_set_whatsapp_profile_photo",
    description: "Set or update the profile photo of a WhatsApp Business profile.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      photoUrl: z.string().describe("Public https URL of the photo (JPEG or PNG, max 5 MB), without redirects"),
    }),
    handler: async (args: { accountId: string; photoUrl: string }) => {
      return zernioRequest("POST", "/v1/whatsapp/business-profile/photo", {
        accountId: args.accountId,
        url: args.photoUrl,
      });
    },
  },
  {
    name: "zernio_update_whatsapp_flow",
    description: "Update an existing WhatsApp Flow's metadata (e.g. name).",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID to update"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      name: z.string().optional().describe("Updated flow name"),
    }),
    handler: async (args: { flowId: string; accountId: string; name?: string }) => {
      return zernioRequest("PATCH", apiPath`/v1/whatsapp/flows/${args.flowId}`, {
        accountId: args.accountId,
        name: args.name,
      });
    },
  },
  {
    name: "zernio_delete_whatsapp_flow",
    description: "Delete a WhatsApp Flow that is still a draft. A published flow can only be deprecated.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID to delete"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { flowId: string; accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/flows/${args.flowId}`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_get_whatsapp_flow_json",
    description: "Get the JSON definition of a WhatsApp Flow.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { flowId: string; accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/flows/${args.flowId}/json`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_deprecate_whatsapp_flow",
    description: "Deprecate a published WhatsApp Flow. Irreversible: it can no longer be sent or opened; sessions already open may go on until they complete.",
    inputSchema: z.object({
      flowId: z.string().describe("The WhatsApp Flow ID to deprecate"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { flowId: string; accountId: string }) => {
      return zernioRequest("POST", apiPath`/v1/whatsapp/flows/${args.flowId}/deprecate`, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_send_whatsapp_flow_message",
    description: "Send a WhatsApp message with a button that opens a flow. It goes to a real phone at once.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      to: z.string().describe("Recipient's phone number with country code (e.g. +1234567890)"),
      flowId: z.string().describe("The published WhatsApp Flow ID to send"),
      cta: z.string().max(20).describe("Button text (e.g. 'Book now', max 20 characters)"),
      body: z.string().describe("Message text"),
      header: z.string().optional().describe("Header text"),
      footer: z.string().optional().describe("Footer text"),
      screen: z.string().optional().describe("ID of the flow's first screen to open"),
      draft: z.boolean().optional().describe("Set to true to test a flow that is not published yet"),
    }),
    handler: async (args: { accountId: string; to: string; flowId: string; cta: string; body: string; header?: string; footer?: string; screen?: string; draft?: boolean }) => {
      return zernioRequest("POST", "/v1/whatsapp/flows/send", {
        accountId: args.accountId,
        to: args.to,
        flow_id: args.flowId,
        flow_cta: args.cta,
        body: args.body,
        header: args.header ? { type: "text", text: args.header } : undefined,
        footer: args.footer,
        flow_action_payload: args.screen ? { screen: args.screen } : undefined,
        draft: args.draft,
      });
    },
  },
  {
    name: "zernio_get_whatsapp_group",
    description: "Get details for a specific WhatsApp Group chat.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { groupId: string; accountId: string }) => {
      return zernioRequest("GET", apiPath`/v1/whatsapp/wa-groups/${args.groupId}`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_update_whatsapp_group",
    description: "Update a WhatsApp Group's name, description or join approval.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      subject: z.string().max(128).optional().describe("New group name"),
      description: z.string().max(2048).optional().describe("New group description"),
      joinApprovalMode: z.enum(JOIN_APPROVAL_MODES).optional().describe("Whether people who use the invite link need approval"),
    }),
    handler: async (args: { groupId: string; accountId: string; subject?: string; description?: string; joinApprovalMode?: string }) => {
      return zernioRequest(
        "POST",
        apiPath`/v1/whatsapp/wa-groups/${args.groupId}`,
        { subject: args.subject, description: args.description, joinApprovalMode: args.joinApprovalMode },
        { accountId: args.accountId }
      );
    },
  },
  {
    name: "zernio_delete_whatsapp_group",
    description: "Delete a WhatsApp Group chat and remove everyone in it.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID to delete"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { groupId: string; accountId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/wa-groups/${args.groupId}`, undefined, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_reject_whatsapp_group_join_requests",
    description: "Reject pending join requests for a WhatsApp Group.",
    inputSchema: z.object({
      groupId: z.string().describe("The WhatsApp Group ID"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      phoneNumbers: z.array(z.string()).min(1).describe("Phone numbers whose requests to reject"),
    }),
    handler: async (args: { groupId: string; accountId: string; phoneNumbers: string[] }) => {
      return zernioRequest("DELETE", apiPath`/v1/whatsapp/wa-groups/${args.groupId}/join-requests`, { phoneNumbers: args.phoneNumbers }, { accountId: args.accountId });
    },
  },
  {
    name: "zernio_send_whatsapp_bulk",
    description: "Send a bulk WhatsApp message using a template to multiple contacts at once.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      templateName: z.string().describe("The approved template name to send"),
      contacts: z.array(z.string()).describe("List of contact IDs or phone numbers to send to"),
    }),
    handler: async (args: { accountId: string; templateName: string; contacts: string[] }) => {
      return zernioRequest("POST", "/v1/whatsapp/bulk", {
        accountId: args.accountId,
        templateName: args.templateName,
        contacts: args.contacts,
      });
    },
  },
  {
    name: "zernio_list_whatsapp_contacts",
    description: "List the contacts reached through a connected WhatsApp Business account.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      limit: z.number().max(200).optional().describe("Max contacts to return (max 200)"),
      offset: z.number().optional().describe("Number of contacts to skip for pagination"),
    }),
    handler: async (args: { accountId: string; limit?: number; offset?: number }) => {
      return zernioRequest("GET", "/v1/contacts", undefined, {
        accountId: args.accountId,
        platform: "whatsapp",
        limit: args.limit,
        skip: args.offset,
      });
    },
  },
  {
    name: "zernio_create_whatsapp_contact",
    description: "Create a contact with a WhatsApp number, reached through a connected WhatsApp Business account.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the contact belongs to"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      name: z.string().describe("Contact's full name"),
      phoneNumber: z.string().describe("Contact's phone number with country code (e.g. +1234567890)"),
      email: z.string().optional().describe("Contact's email address"),
    }),
    handler: async (args: { profileId: string; accountId: string; name: string; phoneNumber: string; email?: string }) => {
      return zernioRequest("POST", "/v1/contacts", {
        profileId: args.profileId,
        accountId: args.accountId,
        platform: "whatsapp",
        platformIdentifier: args.phoneNumber,
        name: args.name,
        email: args.email,
      });
    },
  },
  {
    name: "zernio_get_whatsapp_contact",
    description: "Get details for a specific WhatsApp contact, with all its channels.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID, from zernio_list_whatsapp_contacts"),
    }),
    handler: async (args: { contactId: string }) => {
      return zernioRequest("GET", apiPath`/v1/contacts/${args.contactId}`);
    },
  },
  {
    name: "zernio_update_whatsapp_contact",
    description: "Update an existing WhatsApp contact's name or email. The phone number cannot be changed here.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID to update, from zernio_list_whatsapp_contacts"),
      name: z.string().optional().describe("Updated contact name"),
      email: z.string().optional().describe("Updated contact email"),
    }),
    handler: async (args: { contactId: string; name?: string; email?: string }) => {
      return zernioRequest("PATCH", apiPath`/v1/contacts/${args.contactId}`, { name: args.name, email: args.email });
    },
  },
  {
    name: "zernio_delete_whatsapp_contact",
    description: "Permanently delete a contact from Zernio: the whole contact with every channel it has, not only WhatsApp.",
    inputSchema: z.object({
      contactId: z.string().describe("The contact ID to delete, from zernio_list_whatsapp_contacts"),
    }),
    handler: async (args: { contactId: string }) => {
      return zernioRequest("DELETE", apiPath`/v1/contacts/${args.contactId}`);
    },
  },
  {
    name: "zernio_import_whatsapp_contacts",
    description: "Import up to 1000 contacts with WhatsApp numbers at once. A contact that exists already is skipped.",
    inputSchema: z.object({
      profileId: z.string().describe("The profile ID the contacts belong to"),
      accountId: z.string().describe("The WhatsApp Business account ID"),
      contacts: z.array(z.object({
        name: z.string().describe("Contact name"),
        phoneNumber: z.string().describe("Contact phone number with country code"),
        email: z.string().optional().describe("Contact email address"),
      })).min(1).max(1000).describe("Array of contacts to import"),
    }),
    handler: async (args: { profileId: string; accountId: string; contacts: Array<{ name: string; phoneNumber: string; email?: string }> }) => {
      return zernioRequest("POST", "/v1/contacts/bulk", {
        profileId: args.profileId,
        accountId: args.accountId,
        contacts: args.contacts.map(({ name, phoneNumber, email }) => ({ name, platformIdentifier: phoneNumber, email })),
      });
    },
  },
  {
    name: "zernio_bulk_update_whatsapp_contacts",
    description: "Update multiple WhatsApp contacts at once in a connected WhatsApp Business account.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
      contacts: z.array(z.object({
        contactId: z.string().describe("The contact ID to update"),
        name: z.string().optional().describe("Updated contact name"),
        email: z.string().optional().describe("Updated contact email"),
      })).describe("Array of contacts to update"),
    }),
    handler: async (args: { accountId: string; contacts: Array<{ contactId: string; name?: string; email?: string }> }) => {
      return zernioRequest("POST", "/v1/whatsapp/contacts/bulk", {
        accountId: args.accountId,
        contacts: args.contacts,
      });
    },
  },
  {
    name: "zernio_list_whatsapp_contact_groups",
    description: "List all contact groups for a connected WhatsApp Business account.",
    inputSchema: z.object({
      accountId: z.string().describe("The WhatsApp Business account ID"),
    }),
    handler: async (args: { accountId: string }) => {
      return zernioRequest("GET", "/v1/whatsapp/groups", undefined, { accountId: args.accountId });
    },
  },
];

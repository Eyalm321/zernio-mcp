import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { whatsappBusinessTools } from "../../tools/whatsapp-business.js";

const mockRequest = vi.mocked(zernioRequest);

describe("whatsappBusinessTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 43 tools", () => {
    expect(whatsappBusinessTools).toHaveLength(43);
  });

  it("has no duplicate tool names", () => {
    const names = whatsappBusinessTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("input limits", () => {
    const text = (length: number) => "x".repeat(length);
    const phones = (count: number) => Array(count).fill("+14155550100");
    const people = (count: number) => Array(count).fill({ name: "Alice", phoneNumber: "+14155550100" });
    const group = { groupId: "g-1", accountId: "wa-1" };
    const cases: Array<[string, Record<string, unknown>, Array<Record<string, unknown>>]> = [
      ["zernio_create_whatsapp_template", { accountId: "wa-1", name: "welcome_1", category: "UTILITY", language: "es", body: "Hola" }, [{ name: "Welcome" }, { name: "1st" }, { name: "a-b" }]],
      ["zernio_delete_whatsapp_template", { accountId: "wa-1", templateName: "welcome", language: "es" }, [{ language: undefined }, { language: "" }]],
      ["zernio_list_whatsapp_phone_numbers", { status: "active" }, [{ status: "live" }]],
      ["zernio_purchase_whatsapp_phone_number", { profileId: "p-1", country: "US", purchaseIntentId: text(100) }, [{ country: undefined }, { country: "U" }, { country: "USA" }, { purchaseIntentId: text(101) }]],
      ["zernio_update_whatsapp_business_profile", { accountId: "wa-1", about: text(139), description: text(512), websites: ["a", "b"] }, [{ about: text(140) }, { description: text(513) }, { websites: ["a", "b", "c"] }]],
      ["zernio_create_whatsapp_group", { accountId: "wa-1", subject: text(128), description: text(2048), joinApprovalMode: "auto_approve" }, [{ subject: text(129) }, { description: text(2049) }, { joinApprovalMode: "open" }]],
      ["zernio_update_whatsapp_group", { ...group, subject: text(128), description: text(2048), joinApprovalMode: "approval_required" }, [{ subject: text(129) }, { description: text(2049) }, { joinApprovalMode: "open" }]],
      ["zernio_add_whatsapp_group_participants", { ...group, phoneNumbers: phones(8) }, [{ phoneNumbers: [] }, { phoneNumbers: phones(9) }]],
      ["zernio_remove_whatsapp_group_participants", { ...group, phoneNumbers: phones(1) }, [{ phoneNumbers: [] }]],
      ["zernio_approve_whatsapp_group_join_requests", { ...group, phoneNumbers: phones(1) }, [{ phoneNumbers: [] }]],
      ["zernio_reject_whatsapp_group_join_requests", { ...group, phoneNumbers: phones(1) }, [{ phoneNumbers: [] }]],
      ["zernio_send_whatsapp_flow_message", { accountId: "wa-1", to: "+14155550100", flowId: "f-1", cta: text(20), body: "Hi" }, [{ cta: text(21) }]],
      ["zernio_list_whatsapp_contacts", { accountId: "wa-1", limit: 200 }, [{ limit: 201 }]],
      ["zernio_import_whatsapp_contacts", { profileId: "p-1", accountId: "wa-1", contacts: people(1000) }, [{ contacts: [] }, { contacts: people(1001) }]],
    ];
    it.each(cases)("%s takes the API's limits and refuses more", (name, fits, tooFar) => {
      const { inputSchema } = whatsappBusinessTools.find((t) => t.name === name)!;
      expect(inputSchema.safeParse(fits).success).toBe(true);
      for (const wrong of tooFar) {
        expect(inputSchema.safeParse({ ...fits, ...wrong }).success, JSON.stringify(wrong).slice(0, 80)).toBe(false);
      }
    });
  });

  describe("zernio_get_whatsapp_business_profile", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_business_profile")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/business-profile", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_update_whatsapp_business_profile", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_update_whatsapp_business_profile")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const profile = {
        accountId: "wa-1", about: "Short", description: "A business", websites: ["https://biz.com"],
        vertical: "RETAIL", email: "hi@biz.com", address: "123 Main St",
      };
      await tool.handler(profile);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/business-profile", profile);
    });
  });

  describe("zernio_list_whatsapp_templates", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_templates")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/templates", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_create_whatsapp_template", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_create_whatsapp_template")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("sends the texts as components, with the sample values", async () => {
      await tool.handler({
        accountId: "wa-1", name: "welcome", category: "MARKETING", language: "en_US",
        header: "For {{1}}", headerExample: "Ana", body: "Hello {{1}}, code {{2}} is yours.", bodyExamples: ["Ana", "A1"], footer: "Reply STOP",
      });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/templates", {
        accountId: "wa-1", name: "welcome", category: "MARKETING", language: "en_US",
        components: [
          { type: "header", format: "text", text: "For {{1}}", example: { header_text: ["Ana"] } },
          { type: "body", text: "Hello {{1}}, code {{2}} is yours.", example: { body_text: [["Ana", "A1"]] } },
          { type: "footer", text: "Reply STOP" },
        ],
      });
    });
    it("sends a body alone without empty parts", async () => {
      await tool.handler({ accountId: "wa-1", name: "hi", category: "UTILITY", language: "es", body: "Hola" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/templates", {
        accountId: "wa-1", name: "hi", category: "UTILITY", language: "es", components: [{ type: "body", text: "Hola" }],
      });
    });
    it("sends no example for an empty list of samples", async () => {
      await tool.handler({ accountId: "wa-1", name: "hi", category: "UTILITY", language: "es", body: "Hola", bodyExamples: [] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/templates", expect.objectContaining({ components: [{ type: "body", text: "Hola" }] }));
    });
  });

  describe("zernio_list_whatsapp_phone_numbers", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_phone_numbers")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "p-1", status: "active" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/phone-numbers", undefined, { profileId: "p-1", status: "active" });
    });
  });

  describe("zernio_purchase_whatsapp_phone_number", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_purchase_whatsapp_phone_number")!;
    it("says that it spends money, and where the prices are", () => {
      expect(tool.description).toContain("spends money");
      expect(tool.description).toContain("https://zernio.com/api/v1/phone-numbers/countries");
    });
    it("asks for the ID that keeps a retry from buying a second number", () => {
      expect(tool.inputSchema.safeParse({ profileId: "p-1", country: "US", purchaseIntentId: "i-1" }).success).toBe(true);
      expect(tool.inputSchema.safeParse({ profileId: "p-1", country: "US" }).success).toBe(false);
      expect(tool.inputSchema.safeParse({ profileId: "p-1", country: "US", purchaseIntentId: "" }).success).toBe(false);
    });
    it("calls zernioRequest correctly", async () => {
      const purchase = { profileId: "p-1", country: "US", phoneNumber: "+14155550100", purchaseIntentId: "i-1", allowMultiple: false };
      await tool.handler(purchase);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/phone-numbers/purchase", purchase);
    });
  });

  describe("zernio_request_whatsapp_verification_code", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_request_whatsapp_verification_code")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("asks for a number bought through Zernio by its ID", async () => {
      await tool.handler({ phoneNumberId: "pn-1", method: "sms" as const });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/phone-numbers/pn-1/whatsapp/request-code", { method: "SMS" });
    });
    it("asks for an own number by its account", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/accounts/wa-1/whatsapp/request-code", { method: undefined });
    });
    it("refuses both or neither", async () => {
      await expect(tool.handler({ phoneNumberId: "pn-1", accountId: "wa-1" })).rejects.toThrow("either phoneNumberId");
      await expect(tool.handler({ method: "sms" as const })).rejects.toThrow("either phoneNumberId");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_verify_whatsapp_phone_number", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_verify_whatsapp_phone_number")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", code: "123456" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/accounts/wa-1/whatsapp/verify-code", { code: "123456" });
    });
  });

  describe("zernio_create_whatsapp_flow", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_create_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", name: "Booking", categories: ["APPOINTMENT_BOOKING"] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows", {
        accountId: "wa-1", name: "Booking", categories: ["APPOINTMENT_BOOKING"],
      });
    });
  });

  describe("zernio_publish_whatsapp_flow", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_publish_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows/flow-1/publish", { accountId: "wa-1" });
    });
  });

  describe("zernio_upload_whatsapp_flow_json", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_upload_whatsapp_flow_json")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1", flowJson: '{"screens":[]}' });
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/whatsapp/flows/flow-1/json", {
        accountId: "wa-1", flow_json: '{"screens":[]}',
      });
    });
  });

  describe("zernio_list_whatsapp_groups", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_groups")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/wa-groups", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_create_whatsapp_group", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_create_whatsapp_group")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      const group = { accountId: "wa-1", subject: "Team Chat", description: "Us", joinApprovalMode: "approval_required" };
      await tool.handler(group);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/wa-groups", group);
    });
  });

  describe("zernio_add_whatsapp_group_participants", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_add_whatsapp_group_participants")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1", phoneNumbers: ["+789"] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/wa-groups/grp-1/participants", { phoneNumbers: ["+789"] }, { accountId: "wa-1" });
    });
  });

  describe("zernio_remove_whatsapp_group_participants", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_remove_whatsapp_group_participants")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1", phoneNumbers: ["+789"] });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/wa-groups/grp-1/participants", { phoneNumbers: ["+789"] }, { accountId: "wa-1" });
    });
  });

  describe("zernio_create_whatsapp_group_invite_link", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_create_whatsapp_group_invite_link")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/wa-groups/grp-1/invite-link", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_list_whatsapp_group_join_requests", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_group_join_requests")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/wa-groups/grp-1/join-requests", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_approve_whatsapp_group_join_requests", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_approve_whatsapp_group_join_requests")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1", phoneNumbers: ["+1", "+2"] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/wa-groups/grp-1/join-requests", { phoneNumbers: ["+1", "+2"] }, { accountId: "wa-1" });
    });
  });

  describe("zernio_get_whatsapp_template", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_template")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ templateName: "welcome", accountId: "wa-1", language: "es" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/templates/welcome", undefined, { accountId: "wa-1", language: "es" });
    });
  });

  describe("zernio_update_whatsapp_template", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_update_whatsapp_template")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ templateName: "welcome", accountId: "wa-1", language: "es", body: "Hi there!", header: "Hey", footer: "Bye" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/whatsapp/templates/welcome", {
        accountId: "wa-1", language: "es",
        components: [{ type: "header", format: "text", text: "Hey" }, { type: "body", text: "Hi there!" }, { type: "footer", text: "Bye" }],
      });
    });
    it("requires the body, because the new content replaces the whole template", () => {
      expect(tool.inputSchema.safeParse({ templateName: "welcome", accountId: "wa-1", footer: "Bye" }).success).toBe(false);
    });
  });

  describe("zernio_delete_whatsapp_template", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_delete_whatsapp_template")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ templateName: "welcome", accountId: "wa-1", language: "es" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/templates/welcome", undefined, { accountId: "wa-1", language: "es" });
    });
    it("refuses an empty language, which would delete every language", async () => {
      await expect(tool.handler({ templateName: "welcome", accountId: "wa-1", language: "" })).rejects.toThrow("language is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_get_whatsapp_phone_number", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_phone_number")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ phoneNumberId: "pn-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/phone-numbers/pn-1");
    });
  });

  describe("zernio_release_whatsapp_phone_number", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_release_whatsapp_phone_number")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ phoneNumberId: "pn-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/phone-numbers/pn-1");
    });
  });

  describe("zernio_get_whatsapp_display_name", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_display_name")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/business-profile/display-name", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_set_whatsapp_display_name", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_set_whatsapp_display_name")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", displayName: "My Biz" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/business-profile/display-name", {
        accountId: "wa-1", displayName: "My Biz",
      });
    });
  });

  describe("zernio_set_whatsapp_profile_photo", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_set_whatsapp_profile_photo")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", photoUrl: "https://example.com/photo.jpg" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/business-profile/photo", {
        accountId: "wa-1", url: "https://example.com/photo.jpg",
      });
    });
  });

  describe("zernio_update_whatsapp_flow", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_update_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1", name: "Updated Flow" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/whatsapp/flows/flow-1", {
        accountId: "wa-1", name: "Updated Flow",
      });
    });
  });

  describe("zernio_delete_whatsapp_flow", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_delete_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/flows/flow-1", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_get_whatsapp_flow_json", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_flow_json")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/flows/flow-1/json", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_deprecate_whatsapp_flow", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_deprecate_whatsapp_flow")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ flowId: "flow-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows/flow-1/deprecate", { accountId: "wa-1" });
    });
  });

  describe("zernio_send_whatsapp_flow_message", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_send_whatsapp_flow_message")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({
        accountId: "wa-1", to: "+123", flowId: "flow-1", cta: "Book now", body: "Pick a time",
        header: "Booking", footer: "Thanks", screen: "START", draft: true,
      });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows/send", {
        accountId: "wa-1", to: "+123", flow_id: "flow-1", flow_cta: "Book now", body: "Pick a time",
        header: { type: "text", text: "Booking" }, footer: "Thanks", flow_action_payload: { screen: "START" }, draft: true,
      });
    });
    it("leaves out the parts that are not given", async () => {
      await tool.handler({ accountId: "wa-1", to: "+123", flowId: "flow-1", cta: "Go", body: "Hi" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/flows/send", {
        accountId: "wa-1", to: "+123", flow_id: "flow-1", flow_cta: "Go", body: "Hi",
      });
    });
  });

  describe("zernio_get_whatsapp_group", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_group")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/wa-groups/grp-1", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_update_whatsapp_group", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_update_whatsapp_group")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1", subject: "Renamed", description: "New", joinApprovalMode: "auto_approve" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/wa-groups/grp-1", {
        subject: "Renamed", description: "New", joinApprovalMode: "auto_approve",
      }, { accountId: "wa-1" });
    });
  });

  describe("zernio_delete_whatsapp_group", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_delete_whatsapp_group")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/wa-groups/grp-1", undefined, { accountId: "wa-1" });
    });
  });

  describe("zernio_reject_whatsapp_group_join_requests", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_reject_whatsapp_group_join_requests")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ groupId: "grp-1", accountId: "wa-1", phoneNumbers: ["+1"] });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/whatsapp/wa-groups/grp-1/join-requests", { phoneNumbers: ["+1"] }, { accountId: "wa-1" });
    });
  });

  describe("zernio_send_whatsapp_bulk", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_send_whatsapp_bulk")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", templateName: "welcome", contacts: ["ct-1", "ct-2"] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/whatsapp/bulk", {
        accountId: "wa-1", templateName: "welcome", contacts: ["ct-1", "ct-2"],
      });
    });
  });

  describe("zernio_list_whatsapp_contacts", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_contacts")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1", limit: 10, offset: 20 });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts", undefined, {
        accountId: "wa-1", platform: "whatsapp", limit: 10, skip: 20,
      });
    });
  });

  describe("zernio_create_whatsapp_contact", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_create_whatsapp_contact")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("sends the phone number as the contact's WhatsApp channel", async () => {
      await tool.handler({ profileId: "p-1", accountId: "wa-1", name: "John Doe", phoneNumber: "+1234567890", email: "john@test.com" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/contacts", {
        profileId: "p-1", accountId: "wa-1", platform: "whatsapp", platformIdentifier: "+1234567890", name: "John Doe", email: "john@test.com",
      });
    });
  });

  describe("zernio_get_whatsapp_contact", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_get_whatsapp_contact")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "wc-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts/wc-1");
    });
  });

  describe("zernio_update_whatsapp_contact", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_update_whatsapp_contact")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "wc-1", name: "Jane Doe", email: "jane@test.com" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/contacts/wc-1", { name: "Jane Doe", email: "jane@test.com" });
    });
  });

  describe("zernio_delete_whatsapp_contact", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_delete_whatsapp_contact")!;
    it("says that the whole contact goes", () => { expect(tool.description).toContain("every channel"); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "wc-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/contacts/wc-1");
    });
  });

  describe("zernio_import_whatsapp_contacts", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_import_whatsapp_contacts")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("sends each phone number as a channel", async () => {
      await tool.handler({ profileId: "p-1", accountId: "wa-1", contacts: [{ name: "Alice", phoneNumber: "+111", email: "alice@test.com" }] });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/contacts/bulk", {
        profileId: "p-1", accountId: "wa-1", contacts: [{ name: "Alice", platformIdentifier: "+111", email: "alice@test.com" }],
      });
    });
  });

  describe("zernio_list_whatsapp_contact_groups", () => {
    const tool = whatsappBusinessTools.find((t) => t.name === "zernio_list_whatsapp_contact_groups")!;
    it("exists with description", () => { expect(tool).toBeDefined(); expect(tool.description).toBeTruthy(); });
    it("calls zernioRequest correctly", async () => {
      await tool.handler({ accountId: "wa-1" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/whatsapp/groups", undefined, { accountId: "wa-1" });
    });
  });
});

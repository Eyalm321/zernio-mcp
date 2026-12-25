import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../client.js", () => ({
  zernioRequest: vi.fn().mockResolvedValue({ success: true }),
}));

import { zernioRequest } from "../../client.js";
import { contactTools } from "../../tools/contacts.js";

const mockRequest = vi.mocked(zernioRequest);

describe("contactTools", () => {
  beforeEach(() => {
    mockRequest.mockClear();
  });

  it("exports 11 tools", () => {
    expect(contactTools).toHaveLength(11);
  });

  it("has no duplicate tool names", () => {
    const names = contactTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("zernio_list_contacts", () => {
    const tool = contactTools.find((t) => t.name === "zernio_list_contacts")!;

    it("exists with description and schema", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema).toBeDefined();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ limit: 50, search: "john" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts", undefined, {
        limit: 50,
        search: "john",
      });
    });
  });

  describe("zernio_get_contact", () => {
    const tool = contactTools.find((t) => t.name === "zernio_get_contact")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "ct-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts/ct-123");
    });
  });

  describe("zernio_create_contact", () => {
    const tool = contactTools.find((t) => t.name === "zernio_create_contact")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const contact = {
        profileId: "prof-1",
        name: "John Doe",
        email: "john@test.com",
        tags: ["lead"],
        accountId: "acc-1",
        platform: "whatsapp",
        platformIdentifier: "+15550100",
      };
      await tool.handler(contact);
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/contacts", contact);
    });

    it("refuses half a channel, as the API does", async () => {
      await expect(
        tool.handler({ profileId: "prof-1", name: "John Doe", platformIdentifier: "+15550100" })
      ).rejects.toThrow("accountId, platform and platformIdentifier together");
      expect(mockRequest).not.toHaveBeenCalled();
    });

    it("refuses a displayIdentifier without a channel", async () => {
      await expect(
        tool.handler({ profileId: "prof-1", name: "John Doe", displayIdentifier: "@john" })
      ).rejects.toThrow("accountId, platform and platformIdentifier together");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_update_contact", () => {
    const tool = contactTools.find((t) => t.name === "zernio_update_contact")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "ct-123", name: "Jane", company: "Acme" });
      expect(mockRequest).toHaveBeenCalledWith("PATCH", "/v1/contacts/ct-123", { name: "Jane", company: "Acme" });
    });
  });

  describe("zernio_delete_contact", () => {
    const tool = contactTools.find((t) => t.name === "zernio_delete_contact")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "ct-123" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/contacts/ct-123");
    });
  });

  describe("zernio_bulk_create_contacts", () => {
    const tool = contactTools.find((t) => t.name === "zernio_bulk_create_contacts")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      const contacts = [
        { name: "Alice", email: "alice@test.com" },
        { name: "Bob", platformIdentifier: "+15550100" },
      ];
      await tool.handler({ profileId: "prof-1", accountId: "acc-1", contacts });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/contacts/bulk", { profileId: "prof-1", accountId: "acc-1", contacts });
    });

    it("refuses a platformIdentifier without an account", async () => {
      await expect(
        tool.handler({ profileId: "prof-1", contacts: [{ name: "Bob", platformIdentifier: "+15550100" }] })
      ).rejects.toThrow("accountId is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_get_contact_channels", () => {
    const tool = contactTools.find((t) => t.name === "zernio_get_contact_channels")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "ct-123" });
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/contacts/ct-123/channels");
    });
  });

  describe("zernio_update_contact_field", () => {
    const tool = contactTools.find((t) => t.name === "zernio_update_contact_field")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ contactId: "ct-123", fieldSlug: "company", value: "Acme" });
      expect(mockRequest).toHaveBeenCalledWith(
        "PUT",
        "/v1/contacts/ct-123/fields/company",
        { value: "Acme" }
      );
    });

    it.each([42, 0, true, false])("takes %s and sends it with its type", async (value) => {
      const args = tool.inputSchema.parse({ contactId: "ct-123", fieldSlug: "score", value });
      await tool.handler(args as never);
      expect(mockRequest).toHaveBeenCalledWith("PUT", "/v1/contacts/ct-123/fields/score", { value });
    });
  });

  describe("zernio_list_custom_fields", () => {
    const tool = contactTools.find((t) => t.name === "zernio_list_custom_fields")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({} as any);
      expect(mockRequest).toHaveBeenCalledWith("GET", "/v1/custom-fields");
    });
  });

  describe("zernio_create_custom_field", () => {
    const tool = contactTools.find((t) => t.name === "zernio_create_custom_field")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ profileId: "prof-1", name: "Company", type: "text", slug: "company" });
      expect(mockRequest).toHaveBeenCalledWith("POST", "/v1/custom-fields", {
        profileId: "prof-1",
        name: "Company",
        type: "text",
        slug: "company",
      });
    });

    it("refuses a select field without choices", async () => {
      await expect(tool.handler({ profileId: "prof-1", name: "Size", type: "select" })).rejects.toThrow("options is required");
      expect(mockRequest).not.toHaveBeenCalled();
    });
  });

  describe("zernio_delete_custom_field", () => {
    const tool = contactTools.find((t) => t.name === "zernio_delete_custom_field")!;

    it("exists with description", () => {
      expect(tool).toBeDefined();
      expect(tool.description).toBeTruthy();
    });

    it("calls zernioRequest correctly", async () => {
      await tool.handler({ fieldId: "field-1" });
      expect(mockRequest).toHaveBeenCalledWith("DELETE", "/v1/custom-fields/field-1");
    });
  });
});

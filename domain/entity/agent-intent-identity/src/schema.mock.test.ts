import { ZodError } from "zod";
import {
  mockAgentIntentIdentityRecord,
  mockApp18Identity,
  mockApp18Trustchain,
  mockMemberCredentials,
} from "./schema.mock";

describe("schema mocks", () => {
  it("should build valid values that take overrides", () => {
    expect(mockMemberCredentials({ pubkey: `03${"b".repeat(64)}` }).pubkey).toBe(
      `03${"b".repeat(64)}`,
    );
    expect(mockApp18Trustchain({ rootId: "root-2" }).rootId).toBe("root-2");
    expect(mockAgentIntentIdentityRecord({ trustchain: null }).trustchain).toBeNull();
    expect(mockApp18Identity().trustchain).toEqual(mockApp18Trustchain());
  });

  it("should refuse an override the schema rejects", () => {
    expect(() => mockMemberCredentials({ privatekey: "11ff" })).toThrow(ZodError);
  });
});

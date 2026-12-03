// Copied from @ledgerhq/agent-intent-sdk 74cde86 (src/agentMembers.test.ts); replace with the SDK once the wallet depends on it.
import {
  encodeAgentMemberName,
  encodeBrowserMemberName,
  isAgentMember,
  normalizeAgentKey,
} from "./agentMembers";
import { AgentIntentSdkError } from "./bytes";

// LKRP's Permissions.MEMBER, Permissions.KEY_READER and Permissions.KEY_CREATOR.
const MEMBER = 0;
const KEY_READER = 0x01;
const KEY_CREATOR = 0x02;

describe("Trustchain member names", () => {
  it("encodes browser names containing Unicode, colons, and percent characters", () => {
    expect(encodeBrowserMemberName("Quentin's Ledger: 100% 🔐")).toBe(
      "agent-intent:v1:browser:Quentin's%20Ledger%3A%20100%25%20%F0%9F%94%90",
    );
  });

  it("uses the plain agent display name without a prefix or version", () => {
    expect(encodeAgentMemberName("Épargne: 50% 🤖")).toBe("Épargne: 50% 🤖");
  });

  it("rejects empty and over-long encoder inputs", () => {
    expect(() => encodeBrowserMemberName(" ")).toThrow(AgentIntentSdkError);
    expect(() => encodeAgentMemberName("")).toThrow(AgentIntentSdkError);
    expect(() => encodeAgentMemberName("a".repeat(81))).toThrow(AgentIntentSdkError);
    expect(encodeAgentMemberName("a".repeat(80))).toHaveLength(80);
  });

  it("counts the name limit in UTF-16 units, so 41 emoji are over it", () => {
    expect(() => encodeAgentMemberName("🤖".repeat(41))).toThrow("at most 80 UTF-16 code units");
  });

  it.each([
    ["agent", encodeAgentMemberName],
    ["browser", encodeBrowserMemberName],
  ])("rejects an %s name cut in the middle of an emoji", (_, encode) => {
    const cut = `${"a".repeat(79)}🤖`.slice(0, 80);

    expect(() => encode(cut)).toThrow("must be well-formed Unicode");
    expect(() => encode(cut)).toThrow(AgentIntentSdkError);
  });

  it("rejects a lone low surrogate before other text", () => {
    expect(() => encodeAgentMemberName("\uDC00a")).toThrow("must be well-formed Unicode");
  });

  it("accepts an agent name of 212 UTF-8 bytes, the most an LKRP member name holds", () => {
    const name = `${"中".repeat(70)}ab`;

    expect(new TextEncoder().encode(name)).toHaveLength(212);
    expect(encodeAgentMemberName(name)).toBe(name);
  });

  it.each([
    ["an agent name over 212 UTF-8 bytes", () => encodeAgentMemberName("中".repeat(71))],
    // 24 bytes of prefix, then 9 per percent-encoded "中": 213.
    [
      "a browser name whose encoding exceeds 212 bytes",
      () => encodeBrowserMemberName("中".repeat(21)),
    ],
  ])("rejects %s", (_, encode) => {
    expect(encode).toThrow("at most 212 bytes in UTF-8");
    expect(encode).toThrow(AgentIntentSdkError);
  });

  it("classifies identify-only members independently of their stored name", () => {
    const valid = { id: "agent", name: encodeAgentMemberName("Buyer"), permissions: MEMBER };

    const legacy = { ...valid, name: "legacy encoded value" };
    const keyReader = { ...valid, permissions: KEY_READER };
    const keyCreator = { ...valid, permissions: KEY_CREATOR };

    expect(isAgentMember(valid)).toBe(true);
    expect(isAgentMember(legacy)).toBe(true);
    expect(isAgentMember(keyReader)).toBe(false);
    expect(isAgentMember(keyCreator)).toBe(false);
  });

  it("normalizes an agent key to lowercase", () => {
    expect(normalizeAgentKey("02AbCd")).toBe("02abcd");
  });
});

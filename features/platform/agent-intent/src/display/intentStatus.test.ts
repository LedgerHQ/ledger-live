import { AgentIntentRecordStatusSchema, type AgentIntentStatus } from "@domain/entity-agent-intent";
import { intentStatusAppearance, isKnownIntentStatus } from "./intentStatus";

describe("intentStatusAppearance", () => {
  it.each<[AgentIntentStatus, string]>([
    ["success", "success"],
    ["rejected", "error"],
    ["failed", "error"],
    ["expired", "warning"],
    ["created", "warning"],
    ["signed", "gray"],
    ["broadcast", "gray"],
    ["cancelled", "gray"],
  ])("should show a %s intent as %s", (status, appearance) => {
    expect(intentStatusAppearance(status)).toBe(appearance);
  });

  it("should show a status this build does not know as gray", () => {
    expect(intentStatusAppearance(AgentIntentRecordStatusSchema.parse("refunded"))).toBe("gray");
  });
});

describe("isKnownIntentStatus", () => {
  it("should not take an inherited object key for a status", () => {
    expect(isKnownIntentStatus(AgentIntentRecordStatusSchema.parse("toString"))).toBe(false);
  });
});

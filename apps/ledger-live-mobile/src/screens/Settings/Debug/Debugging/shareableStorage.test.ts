import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { redactPrivateValues } from "./shareableStorage";

describe("redactPrivateValues", () => {
  it("should redact the Agent Intent identity and keep every other key", () => {
    const stored = JSON.stringify({
      settings: { theme: "dark" },
      trustchain: { rootId: "root" },
      agentIntentIdentity: { production: mockAgentIntentIdentityRecord() },
    });

    expect(JSON.parse(redactPrivateValues(stored))).toEqual({
      settings: { theme: "dark" },
      trustchain: { rootId: "root" },
      agentIntentIdentity: "[redacted]",
    });
  });
});

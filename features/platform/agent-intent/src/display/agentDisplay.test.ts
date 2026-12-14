import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import { agentName, agentSourceLabel, formatAgentId, shortenKey } from "./agentDisplay";

const PUBKEY = "02a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

describe("agentDisplay", () => {
  it("should name an agent by its profile", () => {
    const profile = mockAgentProfileRecord({
      profile: { name: " Oscar\u2019s agent ", description: "d", source: "openclaw" },
    });

    expect(agentName(PUBKEY, profile)).toBe("Oscar\u2019s agent");
  });

  it("should name an agent without a profile by its shortened key", () => {
    expect(agentName(PUBKEY)).toBe(shortenKey(PUBKEY));
    expect(shortenKey(PUBKEY)).toBe("02a1b2\u20268f90");
  });

  it("should label a known source and keep an unknown one as is", () => {
    expect(agentSourceLabel("openclaw")).toBe("OpenClaw");
    expect(agentSourceLabel("my-bot")).toBe("my-bot");
  });

  it.each(["constructor", "toString", "__proto__"])(
    "should keep the unknown source %s as is",
    source => {
      expect(agentSourceLabel(source)).toBe(source);
    },
  );

  it("should identify an agent by its key fingerprint", () => {
    expect(formatAgentId(PUBKEY)).toBe("ADKZ auWC jphA fx");
  });

  it("should shorten a key that has no fingerprint", () => {
    expect(formatAgentId("02a1b2c3d4e5")).toBe("02a1b2\u2026d4e5");
  });
});

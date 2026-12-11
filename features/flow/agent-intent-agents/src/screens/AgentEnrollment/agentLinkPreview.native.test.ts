import { previewAgentLink } from "./agentLinkPreview";

const NOW = new Date("2026-12-09T10:00:00Z");

const enrollmentLink = {
  v: "2",
  publicKey: "02a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
  name: "Portfolio Bot",
  description: "Proposes portfolio operations.",
  source: "hermes",
  expiresAt: "2026-12-09T10:15:00Z",
  signature: "3045",
  channelEnvironment: "production",
};

describe("previewAgentLink", () => {
  it("should read the agent of an enrollment link", () => {
    expect(previewAgentLink(enrollmentLink, NOW)).toEqual({
      status: "valid",
      request: {
        publicKey: enrollmentLink.publicKey,
        name: "Portfolio Bot",
        description: "Proposes portfolio operations.",
        source: "hermes",
        expiresAt: "2026-12-09T10:15:00Z",
        signature: "3045",
      },
    });
  });

  it("should mark a recovery link as a recovery", () => {
    const validation = previewAgentLink({ ...enrollmentLink, v: "3", recovery: "true" }, NOW);

    expect(validation).toMatchObject({ status: "valid", request: { recovery: true } });
  });

  it("should refuse a link from an outdated agent CLI", () => {
    expect(previewAgentLink({ ...enrollmentLink, v: "1" }, NOW)).toEqual({
      status: "invalid",
      reason: "outdated",
      recovery: false,
    });
  });

  it.each(["publicKey", "name", "description", "source", "expiresAt", "signature"])(
    "should refuse a link without %s",
    field => {
      expect(previewAgentLink({ ...enrollmentLink, [field]: " " }, NOW)).toEqual({
        status: "invalid",
        reason: "incomplete",
        recovery: false,
      });
    },
  );

  it.each(["04a1b2", `04${"a".repeat(128)}`, "not hex"])(
    "should refuse the agent key %p, which a device cannot add",
    publicKey => {
      expect(previewAgentLink({ ...enrollmentLink, publicKey }, NOW)).toEqual({
        status: "invalid",
        reason: "unsupportedKey",
        recovery: false,
      });
    },
  );

  it.each(["2026-12-09T10:00:00Z", "not a date"])("should refuse a link expiring at %p", expiry => {
    expect(previewAgentLink({ ...enrollmentLink, v: "3", expiresAt: expiry }, NOW)).toEqual({
      status: "invalid",
      reason: "expired",
      recovery: true,
    });
  });
});

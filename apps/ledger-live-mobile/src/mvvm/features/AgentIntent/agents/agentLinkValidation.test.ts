import { validateAgentLink, type AgentLinkRequest } from "@features/platform-agent-intent";
import { signedLinkRequest, validateEnrollmentLink } from "./agentLinkValidation";

jest.mock("@features/platform-agent-intent", () => ({
  ...jest.requireActual("@features/platform-agent-intent"),
  validateAgentLink: jest.fn(),
}));

const LINK = {
  v: "2",
  publicKey: `03${"ab".repeat(32)}`,
  name: "Portfolio Bot",
  description: "Proposes portfolio operations.",
  source: "hermes",
  expiresAt: "2099-01-01T00:00:00.000Z",
  signature: "3045",
};

const SIGNED_REQUEST: AgentLinkRequest = {
  ...LINK,
  version: "2",
  source: "hermes",
  channel: { environment: "staging", hostPublicKey: `02${"cd".repeat(32)}` },
};

const PREVIEWED_REQUEST = {
  publicKey: LINK.publicKey,
  name: LINK.name,
  description: LINK.description,
  source: LINK.source,
  expiresAt: LINK.expiresAt,
  signature: LINK.signature,
};

function refuse(reason: "invalid-signature" | "channel-required" | "unsupported-public-key") {
  jest.mocked(validateAgentLink).mockReturnValue({ status: "invalid", reason, message: reason });
}

describe("validateEnrollmentLink", () => {
  beforeEach(() => {
    jest
      .mocked(validateAgentLink)
      .mockReset()
      .mockReturnValue({ status: "valid", request: SIGNED_REQUEST });
  });

  it("should show a link whose signature checks out for this environment", () => {
    expect(validateEnrollmentLink(LINK, "staging")).toEqual({
      status: "valid",
      request: PREVIEWED_REQUEST,
    });
    expect(validateAgentLink).toHaveBeenCalledWith(LINK, "staging");
  });

  it("should give the display reason of a link that is incomplete before any signature check", () => {
    expect(validateEnrollmentLink({ ...LINK, name: "" }, "staging")).toEqual({
      status: "invalid",
      reason: "incomplete",
      recovery: false,
    });
    expect(validateAgentLink).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid-signature", "invalid"],
    ["channel-required", "outdated"],
    ["unsupported-public-key", "unsupportedKey"],
  ] as const)("should show a %s refusal as %s", (reason, shown) => {
    refuse(reason);

    expect(validateEnrollmentLink({ ...LINK, v: "3" }, "staging")).toEqual({
      status: "invalid",
      reason: shown,
      recovery: true,
    });
  });
});

describe("signedLinkRequest", () => {
  beforeEach(() => {
    jest
      .mocked(validateAgentLink)
      .mockReset()
      .mockReturnValue({ status: "valid", request: SIGNED_REQUEST });
  });

  it("should give the signed request of the link the user approved", () => {
    expect(signedLinkRequest(LINK, "staging", PREVIEWED_REQUEST)).toBe(SIGNED_REQUEST);
  });

  it("should refuse a request that is not the link's", () => {
    expect(() =>
      signedLinkRequest(LINK, "staging", { ...PREVIEWED_REQUEST, signature: "other" }),
    ).toThrow("The enrollment request does not match its link");
    expect(() =>
      signedLinkRequest(LINK, "staging", { ...PREVIEWED_REQUEST, recovery: true }),
    ).toThrow("The enrollment request does not match its link");
  });

  it("should refuse a link that no longer validates", () => {
    refuse("invalid-signature");

    expect(() => signedLinkRequest(LINK, "staging", PREVIEWED_REQUEST)).toThrow(
      "invalid-signature",
    );
  });
});

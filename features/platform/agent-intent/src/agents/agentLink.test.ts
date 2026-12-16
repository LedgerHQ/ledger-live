import {
  enrollmentRequest,
  enrollmentSearch,
  recoveryRequest,
  recoverySearch,
  uncompressedKeyEnrollmentSearch,
  describedEnrollmentSearch,
  namedEnrollmentSearch,
  namedRecoverySearch,
} from "../__tests__/agentLinkKit";
import { agentEnrollmentSearch } from "../internals/agentIntentSdk/enrollment";
import { agentRecoverySearch } from "../internals/agentIntentSdk/recovery";
import { isAgentRecoveryRequest, validateAgentLink } from "./agentLink";

describe("validateAgentLink", () => {
  it("should accept an enrollment link with a relay channel", () => {
    expect(validateAgentLink(enrollmentSearch(), "production")).toEqual({
      status: "valid",
      request: enrollmentRequest(),
    });
  });

  it("should accept a recovery link with a relay channel and keep its previous trustchain", () => {
    const validation = validateAgentLink(
      agentRecoverySearch(recoveryRequest("root-7")),
      "production",
    );

    expect(validation).toMatchObject({
      status: "valid",
      request: { previousTrustchainId: "root-7" },
    });
    expect(validation.status === "valid" && isAgentRecoveryRequest(validation.request)).toBe(true);
  });

  it.each([
    ["an enrollment link of an outdated CLI", () => enrollmentSearch(false)],
    ["a recovery link without a channel", () => recoverySearch(false)],
  ])("should refuse %s as channel-required", (_label, search) => {
    expect(validateAgentLink(search(), "production")).toMatchObject({
      status: "invalid",
      reason: "channel-required",
    });
  });

  it("should refuse a link for another environment", () => {
    expect(validateAgentLink(enrollmentSearch(), "staging")).toMatchObject({
      status: "invalid",
      reason: "environment-mismatch",
    });
  });

  it("should refuse a signed link with an uncompressed agent key, which no agent stream takes", () => {
    expect(validateAgentLink(uncompressedKeyEnrollmentSearch(), "production")).toMatchObject({
      status: "invalid",
      reason: "unsupported-public-key",
    });
  });

  describe.each([
    ["enrollment", namedEnrollmentSearch],
    ["recovery", namedRecoverySearch],
  ])("a %s link's agent name", (_kind, namedSearch) => {
    it("should accept 210 bytes in UTF-8, the most a Ledger device takes", () => {
      expect(validateAgentLink(namedSearch("漢".repeat(70)), "production")).toMatchObject({
        status: "valid",
      });
    });

    it("should refuse a name with a lone surrogate, which the device would not keep", () => {
      expect(validateAgentLink(namedSearch("Bot \uD83D"), "production")).toMatchObject({
        status: "invalid",
        reason: "unsupported-name",
      });
    });

    it.each([
      ["a line break", "Bot\nSecond line"],
      ["a line separator", "Bot\u2028Second line"],
      ["a NUL character", "Bot\u0000x"],
      ["invisible characters only", "\u200B\u00A0"],
      ["a variation selector only", "\uFE0F"],
      ["a combining grapheme joiner only", "\u034F"],
      ["a Hangul filler only", "\u3164"],
      ["a blank braille pattern only", "\u2800"],
      ["a half fill space only", "\u303F"],
      ["a null notehead only", "\u{1D159}"],
      ["a combining accent only", "\u0301"],
    ])("should refuse a name with %s", (_label, name) => {
      expect(validateAgentLink(namedSearch(name), "production")).toMatchObject({
        status: "invalid",
        reason: "unsupported-name",
      });
    });

    it.each([
      ["spaces and an emoji", "Portfolio Bot \u{1F916}"],
      ["right-to-left text in a direction embedding", "\u202B\u05E9\u05DC\u05D5\u05DD\u202C"],
      ["a direction isolate", "\u2068Bot\u2069"],
    ])("should accept a name with %s", (_label, name) => {
      expect(validateAgentLink(namedSearch(name), "production")).toMatchObject({
        status: "valid",
      });
    });

    it("should refuse 211 bytes before any device step", () => {
      expect(validateAgentLink(namedSearch(`${"漢".repeat(70)}a`), "production")).toMatchObject({
        status: "invalid",
        reason: "unsupported-name",
      });
    });
  });

  it.each([
    ["a NUL character", "Reads balances\u0000"],
    ["a lone surrogate", "Reads balances \uD83D"],
    ["an escape character", "Reads \u001B[31mbalances"],
  ])(
    "should refuse a description with %s, which the profile cannot store",
    (_label, description) => {
      expect(validateAgentLink(describedEnrollmentSearch(description), "production")).toMatchObject(
        {
          status: "invalid",
          reason: "unsupported-description",
        },
      );
    },
  );

  it("should accept a description on several lines with tabs", () => {
    expect(
      validateAgentLink(describedEnrollmentSearch("Reads balances.\n\tNever sends."), "production"),
    ).toMatchObject({ status: "valid" });
  });

  it("should refuse an expired link", () => {
    expect(
      validateAgentLink(enrollmentSearch(), "production", new Date("2100-01-01")),
    ).toMatchObject({ status: "invalid", reason: "expired" });
  });

  it("should refuse a link whose signature does not match its fields", () => {
    const search = { ...agentEnrollmentSearch(enrollmentRequest()), name: "Other Bot" };

    expect(validateAgentLink(search, "production")).toMatchObject({
      status: "invalid",
      reason: "invalid-signature",
    });
  });

  it("should refuse a malformed link with the SDK's message", () => {
    const validation = validateAgentLink({ v: "2" }, "production");

    expect(validation).toMatchObject({ status: "invalid", reason: "malformed" });
    expect(validation.status === "invalid" && validation.message.length).toBeGreaterThan(0);
  });
});

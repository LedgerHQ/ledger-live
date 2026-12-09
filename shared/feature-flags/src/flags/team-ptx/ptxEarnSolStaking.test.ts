import { FEATURE_FLAGS_DEFAULTS } from "../../constants";
import { FeatureIdSchema } from "../../data/schema";
import { ptxEarnSolStaking } from "./ptxEarnSolStaking";

const MADE_UP_VALIDATOR = {
  voteAccount: "ExampleVoteAccountA11111111111111111111111",
  provider: "Provider A",
  icon: "https://icons.example/provider-a.svg",
};

describe("ptxEarnSolStaking", () => {
  it("should default to disabled, without the account page entry and without validators", () => {
    const feature = ptxEarnSolStaking.parse(undefined);

    expect(feature).toEqual({ enabled: false });
    expect(feature.params?.accountPage === true).toBe(false);
    expect(feature.params?.validators).toBeUndefined();
  });

  it("should be registered under its id with that default", () => {
    expect(FeatureIdSchema.options).toContain("ptxEarnSolStaking");
    expect(FEATURE_FLAGS_DEFAULTS.ptxEarnSolStaking).toEqual({ enabled: false });
  });

  describe("account page entry", () => {
    it("should keep the account page entry off for an existing enabled-only value", () => {
      const feature = ptxEarnSolStaking.parse({ enabled: true });

      expect(feature).toEqual({ enabled: true });
      expect(feature.params?.accountPage === true).toBe(false);
    });

    it("should turn the account page entry on with its param", () => {
      const feature = ptxEarnSolStaking.parse({ enabled: true, params: { accountPage: true } });

      expect(feature.params?.accountPage === true).toBe(true);
    });

    it("should accept empty params", () => {
      expect(ptxEarnSolStaking.parse({ enabled: true, params: {} })).toEqual({
        enabled: true,
        params: {},
      });
    });

    it("should reject an account page param that is not a boolean", () => {
      expect(() =>
        ptxEarnSolStaking.parse({ enabled: true, params: { accountPage: "true" } }),
      ).toThrow(/accountPage/);
    });
  });

  describe("highlighted validators", () => {
    it("should accept validators in display order, with or without a provider and an icon", () => {
      const value = {
        enabled: true,
        params: {
          validators: [
            MADE_UP_VALIDATOR,
            { voteAccount: "ExampleVoteAccountB11111111111111111111111", provider: "Provider B" },
            { voteAccount: "ExampleVoteAccountC11111111111111111111111" },
          ],
        },
      };

      expect(ptxEarnSolStaking.parse(value)).toEqual(value);
    });

    it("should accept an empty list and a list next to the account page param", () => {
      expect(ptxEarnSolStaking.parse({ enabled: true, params: { validators: [] } })).toEqual({
        enabled: true,
        params: { validators: [] },
      });
      expect(
        ptxEarnSolStaking.parse({
          enabled: true,
          params: { accountPage: true, validators: [MADE_UP_VALIDATOR] },
        }).params,
      ).toEqual({ accountPage: true, validators: [MADE_UP_VALIDATOR] });
    });

    it("should leave the 10 entries cap to the Earn live app, which owns it", () => {
      const validators = Array.from({ length: 11 }, (_, index) => ({
        voteAccount: `vote-account-${index}`,
      }));

      expect(
        ptxEarnSolStaking.parse({ enabled: true, params: { validators } }).params?.validators,
      ).toHaveLength(11);
    });

    it.each([
      ["validators as an object", { validators: { voteAccount: MADE_UP_VALIDATOR.voteAccount } }],
      ["a vote account that is not a string", { validators: [{ voteAccount: 42 }] }],
      [
        "an entry without a vote account",
        { validators: [{ provider: MADE_UP_VALIDATOR.provider }] },
      ],
      ["an entry that is a bare vote account", { validators: [MADE_UP_VALIDATOR.voteAccount] }],
      ["a provider that is not a string", { validators: [{ ...MADE_UP_VALIDATOR, provider: 1 }] }],
      [
        "an icon that is not a string",
        { validators: [{ ...MADE_UP_VALIDATOR, icon: { href: "x" } }] },
      ],
    ])("should reject %s", (_, params) => {
      expect(ptxEarnSolStaking.safeParse({ enabled: true, params }).success).toBe(false);
    });
  });
});

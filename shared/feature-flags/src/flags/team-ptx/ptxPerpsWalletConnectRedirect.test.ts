import { FEATURE_FLAGS_DEFAULTS } from "../../constants";
import { FeatureIdSchema } from "../../data/schema";
import { ptxPerpsWalletConnectRedirect } from "./ptxPerpsWalletConnectRedirect";

const DEFAULT_VALUE = {
  enabled: false,
  params: { variant: "banner", dappDomains: ["app.hyperliquid.xyz"] },
};

describe("ptxPerpsWalletConnectRedirect", () => {
  it("should default to disabled, with the banner variant and the Hyperliquid domain", () => {
    expect(ptxPerpsWalletConnectRedirect.parse(undefined)).toEqual(DEFAULT_VALUE);
  });

  it("should be registered under its id with that default", () => {
    expect(FeatureIdSchema.options).toContain("ptxPerpsWalletConnectRedirect");
    expect(FEATURE_FLAGS_DEFAULTS.ptxPerpsWalletConnectRedirect).toEqual(DEFAULT_VALUE);
  });

  it.each(["banner", "modal"])("should accept the %s variant", variant => {
    const value = {
      enabled: true,
      params: { variant, dappDomains: ["app.hyperliquid.xyz", "app.example.xyz"] },
    };

    expect(ptxPerpsWalletConnectRedirect.parse(value)).toEqual(value);
  });

  it("should reject an unknown variant", () => {
    const result = ptxPerpsWalletConnectRedirect.safeParse({
      enabled: true,
      params: { variant: "toast", dappDomains: [] },
    });

    expect(result.success).toBe(false);
  });
});

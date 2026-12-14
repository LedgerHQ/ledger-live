import { getWalletApiDeviceIntentSignAttributes } from "./getWalletApiDeviceIntentSignAttributes";

describe("getWalletApiDeviceIntentSignAttributes", () => {
  it("returns enabled false and undefined variant when the flag is missing", () => {
    expect(getWalletApiDeviceIntentSignAttributes(null)).toEqual({
      lwdWalletApiDeviceIntentSignEnabled: false,
      lwdWalletApiDeviceIntentSignVariant: undefined,
    });
  });

  it("returns enabled false and the variant when the flag is disabled", () => {
    expect(
      getWalletApiDeviceIntentSignAttributes({
        enabled: false,
        params: { variantId: "control", enabledManifestIds: [] },
      }),
    ).toEqual({
      lwdWalletApiDeviceIntentSignEnabled: false,
      lwdWalletApiDeviceIntentSignVariant: "control",
    });
  });

  it("returns enabled true and the variant when the flag is enabled", () => {
    expect(
      getWalletApiDeviceIntentSignAttributes({
        enabled: true,
        params: { variantId: "variant_a", enabledManifestIds: ["swap"] },
      }),
    ).toEqual({
      lwdWalletApiDeviceIntentSignEnabled: true,
      lwdWalletApiDeviceIntentSignVariant: "variant_a",
    });
  });

  it("returns enabled true and undefined variant when params are missing", () => {
    expect(
      getWalletApiDeviceIntentSignAttributes({
        enabled: true,
      }),
    ).toEqual({
      lwdWalletApiDeviceIntentSignEnabled: true,
      lwdWalletApiDeviceIntentSignVariant: undefined,
    });
  });
});

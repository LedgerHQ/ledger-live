import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { track } from "@shared/analytics";
import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { trackLegacyFallback } from "./legacyTracking";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => "Pairing"),
}));

const context = (overrides: Partial<DeviceOnboardingContext>) =>
  ({ deviceModelId: DeviceModelId.NANO_S, ...overrides }) as DeviceOnboardingContext;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("trackLegacyFallback", () => {
  it("should send the device model and what the machine knows of it", () => {
    trackLegacyFallback(context({ firmwareVersion: "2.1.0", onboardedOnEntry: true }));

    expect(track).toHaveBeenCalledWith("onboarding_legacy_fallback", {
      source: "Pairing",
      sourceFlow: "onboarding",
      deviceType: "nanoS",
      modelId: "nanoS",
      "onboarding type": "seeded device",
      deviceVersion: "2.1.0",
      onboarded_on_entry: "yes",
    });
  });

  it("should leave the onboarding type out while the device state is not read", () => {
    trackLegacyFallback(context({ onboardedOnEntry: null }));

    expect(track).toHaveBeenCalledWith("onboarding_legacy_fallback", {
      source: "Pairing",
      sourceFlow: "onboarding",
      deviceType: "nanoS",
      modelId: "nanoS",
      deviceVersion: null,
    });
  });
});

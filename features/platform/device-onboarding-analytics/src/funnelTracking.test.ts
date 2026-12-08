import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { SeedPath } from "@features/platform-device-onboarding";
import { seededProps, unseededProps } from "./funnelTracking";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
  trackPage: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => null),
}));

describe("onboarding funnel props", () => {
  it("should send the connected firmware on every seeded event", () => {
    expect(seededProps(DeviceModelId.APEX, "1.1.1")).toMatchObject({
      deviceType: DeviceModelId.APEX,
      onboardingDeviceVersion: "1.1.1",
    });
  });

  it("should send the connected firmware on every unseeded event", () => {
    expect(unseededProps(DeviceModelId.APEX, SeedPath.NewSeed, "1.1.1")).toMatchObject({
      seedConfiguration: "new_seed",
      onboardingDeviceVersion: "1.1.1",
    });
  });

  it("should leave the firmware out while it is not read", () => {
    expect(seededProps(DeviceModelId.APEX, null)).not.toHaveProperty("onboardingDeviceVersion");
    expect(unseededProps(DeviceModelId.APEX, null)).not.toHaveProperty("onboardingDeviceVersion");
  });
});

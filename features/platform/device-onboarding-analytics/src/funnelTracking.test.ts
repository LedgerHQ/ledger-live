import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { SeedPath } from "@features/platform-device-onboarding";
import { seededProps, unseededProps } from "./funnelTracking";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => null),
}));

describe("onboarding funnel props", () => {
  it("should send the connected firmware on every seeded event", () => {
    const props = seededProps(DeviceModelId.APEX, { firmwareVersion: "1.1.1" });
    expect(props).toMatchObject({
      deviceType: DeviceModelId.APEX,
      onboardingDeviceVersion: "1.1.1",
    });
    expect(props).not.toHaveProperty("updatedDeviceVersion");
  });

  it("should send the connected firmware on every unseeded event", () => {
    expect(
      unseededProps(DeviceModelId.APEX, SeedPath.NewSeed, { firmwareVersion: "1.1.1" }),
    ).toMatchObject({ seedConfiguration: "new_seed", onboardingDeviceVersion: "1.1.1" });
  });

  it("should keep the firmware read on entry and send the new one after an OS update", () => {
    const versions = { firmwareVersionOnEntry: "2.6.1", firmwareVersion: "2.8.0" };
    const expected = { onboardingDeviceVersion: "2.6.1", updatedDeviceVersion: "2.8.0" };
    expect(seededProps(DeviceModelId.NANO_X, versions)).toMatchObject(expected);
    expect(unseededProps(DeviceModelId.NANO_X, SeedPath.NewSeed, versions)).toMatchObject(expected);
  });

  it("should leave the firmware out while it is not read", () => {
    const unread = { firmwareVersionOnEntry: null, firmwareVersion: null };
    expect(seededProps(DeviceModelId.APEX, unread)).not.toHaveProperty("onboardingDeviceVersion");
    expect(unseededProps(DeviceModelId.APEX, null)).not.toHaveProperty("onboardingDeviceVersion");
  });

  it("should carry the platform of a host that sets it, and none otherwise", () => {
    expect(seededProps(DeviceModelId.APEX, { platform: "lld" })).toMatchObject({
      platform: "lld",
      overrideExtraProps: "platform",
    });
    expect(seededProps(DeviceModelId.APEX)).not.toHaveProperty("platform");
    expect(seededProps(DeviceModelId.APEX)).not.toHaveProperty("overrideExtraProps");
  });
});

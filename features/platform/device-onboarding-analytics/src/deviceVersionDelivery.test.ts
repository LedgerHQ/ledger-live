import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { setAnalytics, setEnabledFn, setExtraPropsFn, type Analytics } from "@shared/analytics";
import { trackLegacyFallback } from "./legacyTracking";

const context = (overrides: Partial<DeviceOnboardingContext>) =>
  ({ deviceModelId: "apexp", onboardedOnEntry: false, ...overrides }) as DeviceOnboardingContext;

const sentProps = async (client: jest.Mocked<Analytics>) => {
  await new Promise(resolve => setTimeout(resolve, 0));
  return client.track.mock.calls[0][1];
};

describe("device version delivery with a saved device", () => {
  let client: jest.Mocked<Analytics>;

  beforeEach(() => {
    client = { track: jest.fn(), log: jest.fn() } as unknown as jest.Mocked<Analytics>;
    setAnalytics(client);
    setEnabledFn(() => true);
    setExtraPropsFn(() => ({ platform: "mobile", deviceVersion: "1.6.1", modelId: "nanoX" }));
  });

  it("should send the connected device, not the saved one", async () => {
    trackLegacyFallback(context({ firmwareVersion: "1.1.1" }));

    expect(await sentProps(client)).toMatchObject({
      platform: "mobile",
      deviceVersion: "1.1.1",
      modelId: "apex",
    });
  });

  it("should not take the saved device's version when the connected firmware is unknown", async () => {
    trackLegacyFallback(context({ firmwareVersion: null }));

    expect(await sentProps(client)).toMatchObject({ deviceVersion: null, modelId: "apex" });
  });
});

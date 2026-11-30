/**
 * @jest-environment jsdom
 */
import { DeviceModelId } from "@ledgerhq/types-devices";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useShouldRedirect } from "~/renderer/hooks/useAutoRedirectToPostOnboarding/useShouldRedirect";

const lastOnboardedDevice = {
  deviceId: "test-device-id",
  modelId: DeviceModelId.stax,
  wired: true,
};

function featureFlags({ widgetEnabled }: { widgetEnabled: boolean }) {
  return withFlagOverrides({
    onboardingWidget: { enabled: widgetEnabled },
    recoverUpsellPostOnboarding: {
      enabled: true,
      params: { deviceIds: [DeviceModelId.stax] },
    },
  });
}

describe("useShouldRedirect", () => {
  it("should redirect to the post onboarding, not the Recover upsell, when the widget is enabled", () => {
    const { result } = renderHook(() => useShouldRedirect(), {
      initialState: {
        ...featureFlags({ widgetEnabled: true }),
        settings: {
          lastOnboardedDevice,
          hasBeenUpsoldRecover: false,
          hasBeenRedirectedToPostOnboarding: false,
        },
      },
    });

    expect(result.current).toEqual({
      shouldRedirectToRecoverUpsell: false,
      shouldRedirectToPostOnboarding: true,
    });
  });

  it("should keep redirecting to the Recover upsell when the widget is disabled", () => {
    const { result } = renderHook(() => useShouldRedirect(), {
      initialState: {
        ...featureFlags({ widgetEnabled: false }),
        settings: {
          lastOnboardedDevice,
          hasBeenUpsoldRecover: false,
          hasBeenRedirectedToPostOnboarding: false,
        },
      },
    });

    expect(result.current).toEqual({
      shouldRedirectToRecoverUpsell: true,
      shouldRedirectToPostOnboarding: false,
    });
  });

  it("should not redirect to the post onboarding again once it has been redirected, with the widget enabled", () => {
    const { result } = renderHook(() => useShouldRedirect(), {
      initialState: {
        ...featureFlags({ widgetEnabled: true }),
        settings: {
          lastOnboardedDevice,
          hasBeenUpsoldRecover: true,
          hasBeenRedirectedToPostOnboarding: true,
        },
      },
    });

    expect(result.current).toEqual({
      shouldRedirectToRecoverUpsell: false,
      shouldRedirectToPostOnboarding: false,
    });
  });
});

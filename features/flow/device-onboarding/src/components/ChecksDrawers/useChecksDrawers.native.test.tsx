import { act, renderHook } from "@testing-library/react-native";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { track } from "@shared/analytics";
import { onboardingPages, seededProps } from "@features/platform-device-onboarding-analytics";
import { createFakePorts } from "../../__tests__/fakePorts";
import { createFlowWrapper } from "../../__tests__/flowProviders";
import type { GenuineErrorKind, OnboardingDevice } from "../../types";
import {
  useChecksDrawers,
  useChecksErrorDrawers,
  useFirmwareUpdateRequest,
} from "./useChecksDrawers";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const stax: OnboardingDevice = {
  id: "device-id",
  name: "Lily's Stax",
  modelId: DeviceModelId.STAX,
  wired: false,
};
const nanoX: OnboardingDevice = { ...stax, name: "Nano X", modelId: DeviceModelId.NANO_X };

const funnelProps = seededProps(DeviceModelId.STAX);

function setup(ports = createFakePorts()) {
  return createFlowWrapper(ports);
}

function errorInput(overrides: Partial<Parameters<typeof useChecksErrorDrawers>[0]> = {}) {
  return {
    device: stax,
    state: "checking" as const,
    error: null,
    onRetry: jest.fn(),
    onCloseSheet: jest.fn(),
    onErrorCancel: jest.fn(),
    onAllowDismiss: jest.fn(),
    onNotGenuineClose: jest.fn(),
    onOpenExperimentalSettings: jest.fn(),
    ...overrides,
  };
}

const clicks = () => jest.mocked(track).mock.calls.map(([, props]) => props);

beforeEach(() => jest.mocked(track).mockClear());

describe("useChecksErrorDrawers", () => {
  it.each<[GenuineErrorKind, string]>([
    ["declined", "Error: unknown error"],
    ["network", "Error: unknown error"],
    ["unknown", "Error: unknown error"],
    ["provider", "Error: Device OS version not recognized"],
  ])("should name the %s drawer page outside a funnel", (kind, page) => {
    const { FlowWrapper } = setup();
    const { result } = renderHook(() => useChecksErrorDrawers(errorInput({ error: { kind } })), {
      wrapper: FlowWrapper,
    });

    expect(result.current.errorDrawer.isOpen).toBe(true);
    expect(result.current.errorDrawer.kind).toBe(kind);
    expect(result.current.errorDrawer.tracking).toEqual({ trackName: page });
  });

  it("should name the funnel pages when the funnel tracks", () => {
    const { FlowWrapper } = setup();
    const declined = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "declined" }, funnelProps })),
      { wrapper: FlowWrapper },
    );
    const unknown = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "unknown" }, funnelProps })),
      { wrapper: FlowWrapper },
    );
    const notGenuine = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "notGenuine" }, funnelProps })),
      { wrapper: FlowWrapper },
    );

    expect(declined.result.current.errorDrawer.tracking).toEqual({
      trackCategory: onboardingPages.genuineCheckRefused,
      trackProps: funnelProps,
    });
    expect(unknown.result.current.errorDrawer.tracking.trackCategory).toBe(
      onboardingPages.genuineCheckError,
    );
    expect(notGenuine.result.current.notGenuineDrawer.tracking.trackCategory).toBe(
      onboardingPages.genuineCheckError,
    );
    expect(notGenuine.result.current.errorDrawer.isOpen).toBe(false);
  });

  it("should track and forward retry, cancel and skip from the error drawer", () => {
    const { FlowWrapper } = setup();
    const input = errorInput({ error: { kind: "unknown" }, onSkipFirmwareCheck: jest.fn() });
    const { result } = renderHook(() => useChecksErrorDrawers(input), { wrapper: FlowWrapper });

    act(() => result.current.errorDrawer.onRetry());
    act(() => result.current.errorDrawer.onCancel());
    act(() => result.current.errorDrawer.onSkip?.());

    expect(input.onRetry).toHaveBeenCalledTimes(1);
    expect(input.onErrorCancel).toHaveBeenCalledTimes(1);
    expect(input.onSkipFirmwareCheck).toHaveBeenCalledTimes(1);
    expect(clicks().map(props => (props as { button: string }).button)).toEqual([
      "Try again",
      "Cancel",
      "Skip Ledger OS update",
    ]);
  });

  it("should not offer a skip when the check cannot be skipped", () => {
    const { FlowWrapper } = setup();
    const { result } = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "unknown" } })),
      { wrapper: FlowWrapper },
    );

    expect(result.current.errorDrawer.onSkip).toBeUndefined();
  });

  it("should use the funnel retry button after the device refused", () => {
    const { FlowWrapper } = setup();
    const { result } = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "declined" }, funnelProps })),
      { wrapper: FlowWrapper },
    );

    act(() => result.current.errorDrawer.onRetry());

    expect(clicks()).toEqual([
      expect.objectContaining({ page: onboardingPages.genuineCheckRefused }),
    ]);
  });

  it("should open the support page and the settings from the error drawer", () => {
    const { FlowWrapper, openExternal } = setup();
    const input = errorInput({ error: { kind: "provider" } });
    const { result } = renderHook(() => useChecksErrorDrawers(input), { wrapper: FlowWrapper });

    act(() => result.current.errorDrawer.onContactSupport());
    act(() => result.current.errorDrawer.onGoToSettings());

    expect(openExternal).toHaveBeenCalledWith(expect.stringContaining("support.ledger.com"));
    expect(input.onOpenExperimentalSettings).toHaveBeenCalledTimes(1);
    expect(clicks().map(props => (props as { button: string }).button)).toEqual([
      "Contact Ledger Support",
      "Go to settings",
    ]);
  });

  it("should open the support webview and track the not genuine click", () => {
    const { FlowWrapper, openExternal } = setup();
    const { result } = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "notGenuine" } })),
      { wrapper: FlowWrapper },
    );

    act(() => result.current.notGenuineDrawer.onContactSupport());
    act(() => result.current.notGenuineDrawer.onClosePressed());

    expect(openExternal).toHaveBeenCalledWith(
      "https://support.ledger.com/article/4423020306705-zd",
    );
    expect(clicks()).toEqual([{ button: "Contacting support about non genuine device" }]);
  });

  it("should send the funnel props with the not genuine clicks", () => {
    const { FlowWrapper } = setup();
    const { result } = renderHook(
      () => useChecksErrorDrawers(errorInput({ error: { kind: "notGenuine" }, funnelProps })),
      { wrapper: FlowWrapper },
    );

    act(() => result.current.notGenuineDrawer.onContactSupport());
    act(() => result.current.notGenuineDrawer.onClosePressed());

    expect(clicks()).toHaveLength(2);
    for (const props of clicks()) {
      expect(props).toEqual(expect.objectContaining({ page: onboardingPages.genuineCheckError }));
    }
  });

  it("should close a drawer only while it is open and not suspended", () => {
    const { FlowWrapper } = setup();
    const input = errorInput({ error: { kind: "network" } });
    const open = renderHook(() => useChecksErrorDrawers(input), { wrapper: FlowWrapper });
    const suspended = renderHook(() => useChecksErrorDrawers({ ...input, suspendSheets: true }), {
      wrapper: FlowWrapper,
    });

    act(() => open.result.current.errorDrawer.onClose());
    act(() => suspended.result.current.errorDrawer.onClose());

    expect(input.onCloseSheet).toHaveBeenCalledTimes(1);
    expect(suspended.result.current.errorDrawer.isOpen).toBe(false);
  });

  it("should keep the error drawer content while it closes", () => {
    const { FlowWrapper } = setup();
    let error: Parameters<typeof useChecksErrorDrawers>[0]["error"] = { kind: "provider" };
    const { result, rerender } = renderHook(() => useChecksErrorDrawers(errorInput({ error })), {
      wrapper: FlowWrapper,
    });

    error = null;
    rerender(undefined as never);

    expect(result.current.errorDrawer.isOpen).toBe(false);
    expect(result.current.errorDrawer.kind).toBe("provider");
  });

  it("should open the allow sheet while approval is pending, and report its dismissal", () => {
    const { FlowWrapper } = setup();
    const input = errorInput({ state: "awaitingAllow" });
    const { result } = renderHook(() => useChecksErrorDrawers(input), { wrapper: FlowWrapper });

    expect(result.current.allowSheet.isOpen).toBe(true);
    expect(result.current.allowSheet.deviceName).toBe("Lily's Stax");

    act(() => result.current.allowSheet.onClose?.());

    expect(input.onAllowDismiss).toHaveBeenCalledTimes(1);
    expect(result.current.allowSheet.isOpen).toBe(false);
  });

  it("should not open the allow sheet outside the approval, or while suspended", () => {
    const { FlowWrapper } = setup();
    const checking = renderHook(() => useChecksErrorDrawers(errorInput()), {
      wrapper: FlowWrapper,
    });
    const suspended = renderHook(
      () => useChecksErrorDrawers(errorInput({ state: "awaitingAllow", suspendSheets: true })),
      { wrapper: FlowWrapper },
    );

    expect(checking.result.current.allowSheet.isOpen).toBe(false);
    expect(checking.result.current.allowSheet.onClose).toBeUndefined();
    expect(suspended.result.current.allowSheet.isOpen).toBe(false);
  });
});

describe("useFirmwareUpdateRequest", () => {
  const update = { current: "2.3.0", available: "2.5.0" };

  it("should check only Device XP on acceptance and ignore a suspended sheet closing", () => {
    const isOsUpdateSupported = jest.fn(() => false);
    const isBleUpdateSupported = jest.fn(() => true);
    const isNewFirmwareUpdateUxSupported = jest.fn(() => true);
    const { FlowWrapper } = setup(
      createFakePorts({
        isAndroid: true,
        isOsUpdateSupported,
        isBleUpdateSupported,
        isNewFirmwareUpdateUxSupported,
      }),
    );
    const onAcceptUpdate = jest.fn();
    const onContinueWithoutUpdate = jest.fn();
    const { result, rerender } = renderHook(
      (suspendSheets: boolean) =>
        useFirmwareUpdateRequest({
          device: nanoX,
          update,
          onAcceptUpdate,
          onContinueWithoutUpdate,
          suspendSheets,
        }),
      { wrapper: FlowWrapper, initialProps: false },
    );

    expect(isOsUpdateSupported).not.toHaveBeenCalled();
    act(() => result.current.requestUpdate());
    expect(isOsUpdateSupported).toHaveBeenCalledWith({
      modelId: nanoX.modelId,
      wired: false,
      version: update.current,
    });
    expect(result.current.unsupportedUpdate).toMatchObject({
      isOpen: true,
      isUsbRequired: false,
      osUpdate: { modelId: nanoX.modelId, wired: false, ...update },
    });
    expect(onAcceptUpdate).not.toHaveBeenCalled();

    rerender(true);
    act(() => result.current.unsupportedUpdate.onClose());
    expect(onContinueWithoutUpdate).not.toHaveBeenCalled();

    rerender(false);
    act(() => result.current.unsupportedUpdate.onClose());
    expect(onContinueWithoutUpdate).toHaveBeenCalledTimes(1);
    expect(isOsUpdateSupported).toHaveBeenCalledTimes(1);
    expect(isBleUpdateSupported).not.toHaveBeenCalled();
    expect(isNewFirmwareUpdateUxSupported).not.toHaveBeenCalled();
  });

  it("should start the update when the device can take it", () => {
    const { FlowWrapper } = setup();
    const onAcceptUpdate = jest.fn();
    const onRequestUpdate = jest.fn();
    const { result } = renderHook(
      () => useFirmwareUpdateRequest({ device: stax, update, onAcceptUpdate, onRequestUpdate }),
      { wrapper: FlowWrapper },
    );

    act(() => result.current.requestUpdate());

    expect(onRequestUpdate).toHaveBeenCalledTimes(1);
    expect(onAcceptUpdate).toHaveBeenCalledTimes(1);
    expect(result.current.unsupportedUpdate.mounted).toBe(false);
  });

  it("should open the unsupported drawer for a Nano X on Bluetooth below 2.4.0", () => {
    const { FlowWrapper } = setup();
    const onAcceptUpdate = jest.fn();
    const { result } = renderHook(
      () => useFirmwareUpdateRequest({ device: nanoX, update, onAcceptUpdate }),
      { wrapper: FlowWrapper },
    );

    act(() => result.current.requestUpdate());

    expect(onAcceptUpdate).not.toHaveBeenCalled();
    expect(result.current.unsupportedUpdate).toEqual(
      expect.objectContaining({
        isOpen: true,
        mounted: true,
        isUsbRequired: false,
        productName: "Ledger Nano X",
      }),
    );

    act(() => result.current.unsupportedUpdate.onClose());

    expect(result.current.unsupportedUpdate.mounted).toBe(false);
  });

  it("should ask for a USB cable on Android, but not after setup", () => {
    const { FlowWrapper } = setup(createFakePorts({ isAndroid: true }));
    const usb = renderHook(
      () => useFirmwareUpdateRequest({ device: nanoX, update, onAcceptUpdate: jest.fn() }),
      { wrapper: FlowWrapper },
    );
    const afterSetup = renderHook(
      () =>
        useFirmwareUpdateRequest({
          device: nanoX,
          update,
          onAcceptUpdate: jest.fn(),
          updateAfterSetup: true,
        }),
      { wrapper: FlowWrapper },
    );

    act(() => usb.result.current.requestUpdate());
    act(() => afterSetup.result.current.requestUpdate());

    expect(usb.result.current.unsupportedUpdate.isUsbRequired).toBe(true);
    expect(afterSetup.result.current.unsupportedUpdate.isUsbRequired).toBe(false);
  });

  it("should do nothing without an offered update, and keep a suspended drawer hidden", () => {
    const { FlowWrapper } = setup();
    const onAcceptUpdate = jest.fn();
    const none = renderHook(
      () => useFirmwareUpdateRequest({ device: stax, update: null, onAcceptUpdate }),
      { wrapper: FlowWrapper },
    );
    const onUnsupportedClosePressed = jest.fn();
    const suspended = renderHook(
      () =>
        useFirmwareUpdateRequest({
          device: nanoX,
          update,
          onAcceptUpdate,
          onUnsupportedClosePressed,
          suspendSheets: true,
        }),
      { wrapper: FlowWrapper },
    );

    act(() => none.result.current.requestUpdate());
    act(() => suspended.result.current.requestUpdate());
    act(() => suspended.result.current.unsupportedUpdate.onClose());
    suspended.result.current.unsupportedUpdate.onClosePressed?.();

    expect(onAcceptUpdate).not.toHaveBeenCalled();
    expect(suspended.result.current.unsupportedUpdate).toEqual(
      expect.objectContaining({ isOpen: false, mounted: true }),
    );
    expect(onUnsupportedClosePressed).toHaveBeenCalledTimes(1);
  });
});

describe("useChecksDrawers", () => {
  const update = { current: "2.4.0", available: "2.5.0" };

  function drawersInput(overrides: Partial<Parameters<typeof useChecksDrawers>[0]> = {}) {
    return {
      ...errorInput({ state: "updating", device: nanoX }),
      update,
      onAcceptUpdate: jest.fn(),
      onUpdateSheetClosed: jest.fn(),
      ...overrides,
    };
  }

  it("should offer the update, then fall back to the decision screen when the offer closes", () => {
    const { FlowWrapper } = setup();
    const input = drawersInput();
    const { result } = renderHook(() => useChecksDrawers(input), { wrapper: FlowWrapper });

    expect(result.current.updateStep).toBe("offerSheet");
    expect(result.current.headerQuitHidden).toBe(true);
    expect(result.current.firmwareUpdate).toEqual(
      expect.objectContaining({
        isOpen: true,
        firmwareVersion: "2.5.0",
        productName: "Ledger Nano X",
      }),
    );

    act(() => result.current.firmwareUpdate.onClose());

    expect(input.onUpdateSheetClosed).toHaveBeenCalledTimes(1);
    expect(result.current.updateStep).toBe("decisionScreen");
    expect(result.current.headerQuitHidden).toBe(false);

    act(() => result.current.reopenFirmwareOffer());

    expect(result.current.updateStep).toBe("offerSheet");
  });

  it("should keep the header quit button when the offer is on the screen, not in a sheet", () => {
    const { FlowWrapper } = setup({ ...createFakePorts(), firmwareOfferCoversHeader: false });
    const input = drawersInput();
    const { result } = renderHook(() => useChecksDrawers(input), { wrapper: FlowWrapper });

    expect(result.current.updateStep).toBe("offerSheet");
    expect(result.current.headerQuitHidden).toBe(false);
  });

  it("should ignore a close that comes after the offer is no longer open", () => {
    const { FlowWrapper } = setup();
    const input = drawersInput();
    const { result } = renderHook(() => useChecksDrawers(input), { wrapper: FlowWrapper });

    act(() => result.current.firmwareUpdate.onClose());
    act(() => result.current.firmwareUpdate.onClose());

    expect(input.onUpdateSheetClosed).toHaveBeenCalledTimes(1);
  });

  it("should report each unsupported step, and none while suspended", () => {
    const { FlowWrapper } = setup();
    const notEligible = renderHook(
      () => useChecksDrawers(drawersInput({ update: { current: "2.3.0", available: "2.5.0" } })),
      { wrapper: FlowWrapper },
    );
    act(() => notEligible.result.current.unsupportedUpdate.onClose());
    act(() => notEligible.result.current.firmwareUpdate.onUpdate());

    expect(notEligible.result.current.updateStep).toBe("unsupportedNotEligibleDrawer");

    const suspended = renderHook(() => useChecksDrawers(drawersInput({ suspendSheets: true })), {
      wrapper: FlowWrapper,
    });

    expect(suspended.result.current.updateStep).toBeNull();
    expect(suspended.result.current.firmwareUpdate.isOpen).toBe(false);
  });

  it("should report a USB step on Android, and no step without an offer", () => {
    const usb = renderHook(
      () => useChecksDrawers(drawersInput({ update: { current: "2.3.0", available: "2.5.0" } })),
      { wrapper: setup(createFakePorts({ isAndroid: true })).FlowWrapper },
    );
    act(() => usb.result.current.firmwareUpdate.onUpdate());

    expect(usb.result.current.updateStep).toBe("unsupportedUsbDrawer");

    const idle = renderHook(
      () => useChecksDrawers(drawersInput({ state: "checking", update: null })),
      {
        wrapper: setup().FlowWrapper,
      },
    );

    expect(idle.result.current.updateStep).toBeNull();
    expect(idle.result.current.headerQuitHidden).toBe(false);
  });
});

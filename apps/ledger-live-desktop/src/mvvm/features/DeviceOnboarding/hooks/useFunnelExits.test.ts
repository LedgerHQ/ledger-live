import { DeviceModelId } from "@ledgerhq/devices";
import type {
  DeviceOnboardingContext,
  DeviceOnboardingExitReason,
} from "@features/platform-device-onboarding";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import { isRouteAllowedBeforeOnboarding } from "LLD/utils/isRouteAllowedBeforeOnboarding";
import { useFunnelExits } from "./useFunnelExits";

const mockNavigate = jest.fn();
let mockHistoryIndex = 0;
jest.mock("react-router", () => {
  const react = jest.requireActual("react");
  return {
    ...jest.requireActual("react-router"),
    useNavigate: () => mockNavigate,
    UNSAFE_NavigationContext: react.createContext({
      navigator: {
        get index() {
          return mockHistoryIndex;
        },
      },
    }),
  };
});

const mockRedirectToPostOnboarding = jest.fn();
jest.mock("~/renderer/hooks/useAutoRedirectToPostOnboarding", () => ({
  useRedirectToPostOnboardingCallback: () => mockRedirectToPostOnboarding,
}));

const mockExitOutcome = jest.fn();
jest.mock("@features/flow-device-onboarding/web", () => ({
  exitOutcome: (...args: unknown[]) => mockExitOutcome(...args),
}));

const context = {} as DeviceOnboardingContext;
const device = { deviceId: "", modelId: DeviceModelId.stax, wired: true };
const nano = { deviceId: "", modelId: DeviceModelId.nanoX, wired: true };

function render({
  wasReadOnlyAtEntry = true,
  applyExits = true,
  currentDevice = device,
  runDevice,
  osUpdatesEnabled = false,
  touchscreenWarning = false,
  entryState,
}: {
  wasReadOnlyAtEntry?: boolean;
  applyExits?: boolean;
  currentDevice?: typeof device;
  runDevice?: typeof device;
  osUpdatesEnabled?: boolean;
  touchscreenWarning?: boolean;
  entryState?: unknown;
} = {}) {
  const onExit = jest.fn();
  const view = renderHook(
    () =>
      useFunnelExits({
        runDevice,
        wasReadOnlyAtEntry,
        applyExits,
        onExit,
        entryState,
      }),
    {
      initialState: {
        ...withFlagOverrides({
          ldmkOsUpdates: { enabled: osUpdatesEnabled },
          lwdOnboardingCounterfeitWarningTouchscreens: { enabled: touchscreenWarning },
        }),
        devices: { currentDevice, devices: [currentDevice] },
        settings: {
          hasCompletedOnboarding: false,
          lastOnboardedDevice: null,
          hasBeenRedirectedToPostOnboarding: true,
          hasBeenUpsoldRecover: true,
        },
      },
    },
  );
  const leave = (reason: DeviceOnboardingExitReason) =>
    act(() => view.result.current(reason, context));
  return { ...view, leave, onExit };
}

function settings(store: { getState: () => { settings: Record<string, unknown> } }) {
  return store.getState().settings;
}

describe("useFunnelExits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHistoryIndex = 0;
    mockRedirectToPostOnboarding.mockReturnValue(true);
    mockExitOutcome.mockReturnValue("done");
  });

  describe("applyExits off", () => {
    it.each<DeviceOnboardingExitReason>([
      "completed",
      "offerLedgerSync",
      "resumeFirmwareUpdate",
      "legacyFallback",
      "userQuit",
    ])("only reports the %s exit", reason => {
      const { leave, onExit, store } = render({ applyExits: false });

      leave(reason);

      expect(onExit).toHaveBeenCalledWith({ reason, context });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
      expect(settings(store).hasCompletedOnboarding).toBe(false);
      expect(settings(store).lastOnboardedDevice).toBeNull();
    });
  });

  describe("applyExits on", () => {
    it("completes onboarding on completed, then lands on the Recover upsell for a read-only user", () => {
      const { leave, store } = render();

      leave("completed");

      expect(settings(store)).toMatchObject({
        hasCompletedOnboarding: true,
        lastOnboardedDevice: device,
        hasBeenRedirectedToPostOnboarding: false,
        hasBeenUpsoldRecover: false,
        onboardingUseCase: OnboardingUseCase.connectDevice,
      });
      expect(mockRedirectToPostOnboarding).toHaveBeenCalledTimes(1);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("lands on the portfolio when the Recover upsell does not apply", () => {
      mockRedirectToPostOnboarding.mockReturnValue(false);
      const { leave } = render();

      leave("completed");

      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("does not touch the Recover state or redirect when the user was not read-only", () => {
      const { leave, store } = render({ wasReadOnlyAtEntry: false });

      leave("completed");

      expect(settings(store)).toMatchObject({ hasCompletedOnboarding: true });
      expect(settings(store).onboardingUseCase).not.toBe(OnboardingUseCase.connectDevice);
      expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("completes only once when several exits complete", () => {
      const { leave } = render();

      leave("completed");
      leave("userQuit");

      expect(mockRedirectToPostOnboarding).toHaveBeenCalledTimes(1);
    });

    it("leaves the offer to the host, which completes onboarding when the offer ends", () => {
      mockExitOutcome.mockReturnValue("syncOffer");
      const { leave, onExit, store } = render();

      leave("offerLedgerSync");

      expect(onExit).toHaveBeenCalledWith({ reason: "offerLedgerSync", context });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(settings(store).hasCompletedOnboarding).toBe(false);
    });

    it("opens the onboarding firmware recovery with the update requested", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave } = render();

      leave("resumeFirmwareUpdate");

      expect(mockNavigate).toHaveBeenCalledWith(
        "/onboarding/firmware-recovery?firmwareUpdate=true",
      );
    });

    it("hands the update to the legacy sync onboarding, which hosts the OS update recovery, when ldmkOsUpdates is on", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave, store } = render({ osUpdatesEnabled: true });

      leave("resumeFirmwareUpdate");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/sync/stax");
      expect(settings(store).hasCompletedOnboarding).toBe(false);
    });

    it("hands the update through the device picker when the touchscreen counterfeit warning is on", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave } = render({ osUpdatesEnabled: true, touchscreenWarning: true });

      leave("resumeFirmwareUpdate");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device");
    });

    it("keeps a Nano on the firmware recovery route when ldmkOsUpdates is on, since it has no sync onboarding", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave } = render({ osUpdatesEnabled: true, currentDevice: nano });

      leave("resumeFirmwareUpdate");

      expect(mockNavigate).toHaveBeenCalledWith(
        "/onboarding/firmware-recovery?firmwareUpdate=true",
      );
    });

    it("lands on a route the onboarding guard lets through and does not complete onboarding", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave, store } = render();

      leave("resumeFirmwareUpdate");

      const [destination] = mockNavigate.mock.calls[0];
      expect(isRouteAllowedBeforeOnboarding(new URL(destination, "http://app").pathname)).toBe(
        true,
      );
      expect(settings(store).hasCompletedOnboarding).toBe(false);
    });

    it("completes on legacyFallback when the outcome is done", () => {
      const { leave, store } = render();

      leave("legacyFallback");

      expect(settings(store).hasCompletedOnboarding).toBe(true);
    });

    it("goes back on legacyFallback when the outcome is aborted", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave, store } = render();

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith("/");
      expect(settings(store).hasCompletedOnboarding).toBe(false);
    });

    it("sends a touchscreen to the sync onboarding on a legacy outcome", () => {
      mockExitOutcome.mockReturnValue("legacy");
      const { leave } = render();

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith(`/onboarding/sync/${DeviceModelId.stax}`, {
        state: undefined,
      });
    });

    it("sends a touchscreen to the device selection when its counterfeit warning is on", () => {
      mockExitOutcome.mockReturnValue("legacy");
      const { leave } = render({ touchscreenWarning: true });

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { state: undefined });
    });

    it("sends a Nano to the device selection on a legacy outcome", () => {
      mockExitOutcome.mockReturnValue("legacy");
      const { leave } = render({ currentDevice: nano });

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { state: undefined });
    });

    it("keeps the entry state on a legacy outcome, so Back still knows the quick action", () => {
      mockExitOutcome.mockReturnValue("legacy");
      const { leave } = render({ currentDevice: nano, entryState: { fromQuickAction: true } });

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", {
        state: { fromQuickAction: true },
      });
    });

    it("saves the device of the run, not the last discovered one", () => {
      const { leave, store } = render({ currentDevice: device, runDevice: nano });

      leave("completed");

      expect(settings(store).lastOnboardedDevice).toEqual(nano);
    });

    it("routes a legacy outcome by the model of the run's device", () => {
      mockExitOutcome.mockReturnValue("legacy");
      const { leave } = render({ currentDevice: device, runDevice: nano });

      leave("legacyFallback");

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { state: undefined });
    });

    it("goes back one entry on userQuit when there is a previous screen", () => {
      mockExitOutcome.mockReturnValue("aborted");
      mockHistoryIndex = 2;
      const { leave } = render();

      leave("userQuit");

      expect(mockNavigate).toHaveBeenCalledWith(-1);
    });

    it("goes to the portfolio on userQuit when the initial entry was replaced", () => {
      mockExitOutcome.mockReturnValue("aborted");
      mockHistoryIndex = 0;
      const { leave } = render();

      leave("userQuit");

      expect(mockNavigate).toHaveBeenCalledWith("/");
      expect(mockNavigate).not.toHaveBeenCalledWith(-1);
    });

    it("completes on userQuit when the outcome is done", () => {
      const { leave, store } = render();

      leave("userQuit");

      expect(settings(store).hasCompletedOnboarding).toBe(true);
    });

    it("goes back on userQuit when the outcome is aborted", () => {
      mockExitOutcome.mockReturnValue("aborted");
      const { leave, store } = render();

      leave("userQuit");

      expect(settings(store).hasCompletedOnboarding).toBe(false);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });
  });

  describe("unseeded device (onboardedOnEntry === false)", () => {
    const unseededContext = { onboardedOnEntry: false } as DeviceOnboardingContext;

    it("lands on / and saves nothing on userQuit, even when genuine verdict would complete a seeded device and history exists", () => {
      mockExitOutcome.mockReturnValue("done");
      mockHistoryIndex = 2;
      const { result, store } = render();

      act(() => result.current("userQuit", unseededContext));

      expect(mockNavigate).toHaveBeenCalledWith("/");
      expect(mockNavigate).not.toHaveBeenCalledWith(-1);
      expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
      expect(settings(store)).toMatchObject({
        hasCompletedOnboarding: false,
        lastOnboardedDevice: null,
        hasBeenRedirectedToPostOnboarding: true,
        hasBeenUpsoldRecover: true,
      });
    });

    it("does nothing on completed so the post-setup screens can continue", () => {
      mockExitOutcome.mockReturnValue("done");
      const { result, store } = render();

      act(() => result.current("completed", unseededContext));

      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
      expect(settings(store)).toMatchObject({
        hasCompletedOnboarding: false,
        lastOnboardedDevice: null,
      });
    });

    it.each<DeviceOnboardingExitReason>(["userQuit", "completed"])(
      "only reports %s when applyExits is off",
      reason => {
        const { result, onExit, store } = render({ applyExits: false });

        act(() => result.current(reason, unseededContext));

        expect(onExit).toHaveBeenCalledWith({ reason, context: unseededContext });
        expect(mockNavigate).not.toHaveBeenCalled();
        expect(settings(store).hasCompletedOnboarding).toBe(false);
        expect(settings(store).lastOnboardedDevice).toBeNull();
      },
    );
  });
});

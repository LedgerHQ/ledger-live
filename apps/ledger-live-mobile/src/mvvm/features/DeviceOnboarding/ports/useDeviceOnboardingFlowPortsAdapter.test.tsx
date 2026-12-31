import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { ChecksScreen, toChecksScreenProps, toSetupChecks } from "@features/flow-device-onboarding";
import { SetupScreen } from "@features/flow-device-onboarding/native";
import { updateOfferTestIds } from "@features/flow-device-onboarding/testing";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import { DeviceOnboardingProvider } from "../hooks/DeviceOnboardingProvider";
import { WithDeviceOnboardingFlowPorts } from "./WithDeviceOnboardingFlowPorts";

jest.mock("@ledgerhq/lumen-ui-rnative", () => ({
  ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
  BottomSheetHeader: () => null,
  BottomSheetView: jest.requireActual("react-native").View,
  BottomSheetScrollView: jest.requireActual("react-native").ScrollView,
}));

jest.mock(
  "~/components/QueuedDrawer",
  () =>
    ({
      isRequestingToBeOpened,
      children,
    }: {
      isRequestingToBeOpened: boolean;
      children: React.ReactNode;
    }) =>
      isRequestingToBeOpened ? children : null,
);

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  QueuedBottomSheet: jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock")
    .QueuedBottomSheet,
}));

function renderOffer({
  stage = "seeded",
  modelId = DeviceModelId.NANO_X,
  wired = false,
  firmwareVersion = "2.3.0",
  enabled = true,
  skipNeedsConfirmation = false,
}: {
  stage?: "seeded" | "checks" | "osCheck";
  modelId?: DeviceModelId;
  wired?: boolean;
  firmwareVersion?: string;
  enabled?: boolean;
  skipNeedsConfirmation?: boolean;
} = {}) {
  const send = jest.fn();
  const onUpdateAccepted = jest.fn();
  const trackClick = jest.fn();
  const device = { id: "device", name: null, modelId, wired };
  const machineState =
    stage === "osCheck"
      ? "postSetupFirmware.firmwareUpdateOffered"
      : "checks.firmwareUpdateOffered";
  const input = {
    firmwareVersion,
    availableFirmwareVersion: "2.5.0",
    genuineFailureKind: null,
    send,
  };
  const view = render(
    <NotificationsPromptProvider>
      <DeviceOnboardingProvider>
        <WithDeviceOnboardingFlowPorts>
          {stage === "seeded" ? (
            <ChecksScreen
              device={device}
              onOpenExperimentalSettings={jest.fn()}
              {...toChecksScreenProps({
                ...input,
                machineState,
                screenState: "updating",
                inChecksPhase: true,
                firmwareUpToDate: false,
                suspendSheets: false,
                updateAfterSetup: false,
                tracking: { funnelProps: null, trackClick, screensFor: () => [] },
                onUpdateAccepted,
              })}
            />
          ) : (
            <SetupScreen
              device={device}
              stage={{
                index: stage === "osCheck" ? 4 : 0,
                total: 5,
                kind: stage,
                indicator: "loading",
              }}
              onOpenExperimentalSettings={jest.fn()}
              checks={toSetupChecks(
                { ...input, checksPaused: false, deviceNotGenuine: false, skipNeedsConfirmation },
                machineState,
                stage === "osCheck",
              )}
            />
          )}
        </WithDeviceOnboardingFlowPorts>
      </DeviceOnboardingProvider>
    </NotificationsPromptProvider>,
    {
      overrideInitialState: withFlagOverrides({
        deviceOnboardingOsUpdate: { enabled },
        ldmkOsUpdates: { enabled: true },
      }),
    },
  );
  const updateId =
    stage === "seeded" ? "firmware-update-available-drawer-update" : updateOfferTestIds.offerUpdate;
  return { ...view, send, trackClick, onUpdateAccepted, updateId };
}

describe("onboarding OS update compatibility", () => {
  it.each([
    { stage: "seeded" },
    { stage: "checks" },
    { stage: "osCheck" },
    { stage: "seeded", modelId: DeviceModelId.STAX, firmwareVersion: "0.9.0", wired: true },
  ] as const)(
    "should continue from the desktop sheet for an unsupported connection with %o",
    async input => {
      const { user, send, updateId, onUpdateAccepted, trackClick } = renderOffer(input);
      await user.press(screen.getByTestId(updateId));

      expect(screen.getByText(i18n.t("osUpdates.updateOnDesktop.title"))).toBeVisible();
      expect(send).not.toHaveBeenCalled();
      expect(onUpdateAccepted).not.toHaveBeenCalled();

      await user.press(screen.getByText(i18n.t("osUpdates.updateOnDesktop.gotIt")));

      expect(send.mock.calls).toEqual([[{ type: "USER_DECLINE" }]]);
      expect(trackClick).not.toHaveBeenCalled();
    },
  );

  it.each([
    { wired: true, firmwareVersion: "2.3.0" },
    { wired: false, firmwareVersion: "2.4.0" },
  ])("should accept a supported Nano X update with %o", async input => {
    const { user, updateId, send, onUpdateAccepted } = renderOffer(input);
    await user.press(screen.getByTestId(updateId));

    expect(send.mock.calls).toEqual([[{ type: "USER_ACCEPT" }]]);
    expect(onUpdateAccepted).toHaveBeenCalledTimes(1);
  });

  it("should reopen the offer without skipping after closing Device XP", async () => {
    const { user, send, updateId } = renderOffer({
      stage: "osCheck",
      skipNeedsConfirmation: true,
      wired: true,
    });

    expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toHaveProp("accessibilityState", {
      expanded: true,
    });
    expect(send).not.toHaveBeenCalled();
    await user.press(screen.getByTestId(updateId));
    expect(send.mock.calls).toEqual([[{ type: "USER_ACCEPT" }]]);
  });

  it("should still ask for confirmation when closing the unseeded offer", async () => {
    const { user, send } = renderOffer({ stage: "checks", wired: true });
    await user.press(screen.getByTestId(`${updateOfferTestIds.offerSheet}-header-close`));

    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toHaveProp("accessibilityState", {
      expanded: true,
    });
    expect(send).not.toHaveBeenCalled();

    await user.press(screen.getByTestId(updateOfferTestIds.skipConfirm));
    expect(send.mock.calls).toEqual([[{ type: "USER_DECLINE" }]]);
  });

  it("should return to the offer from the legacy drawer when the flag is off", async () => {
    const { user, send, updateId } = renderOffer({ stage: "checks", enabled: false });
    await user.press(screen.getByTestId(updateId));
    await user.press(screen.getByTestId("fw-update-drawer-unsupported-close-btn"));

    expect(send).not.toHaveBeenCalled();
    expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toHaveProp("accessibilityState", {
      expanded: true,
    });
  });
});

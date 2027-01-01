import React, { useId } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { ConnectNewDeviceUIStateTypes } from "@ledgerhq/live-dmk-desktop";
import { getConnectDeviceSubError } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { DialogTitleIdProvider } from "@shared/ui-info-state/web";

import {
  TrackedConnectionErrorState,
  TrackedDiscoveryErrorState,
  TrackedUnknownErrorState,
} from "LLD/components/DeviceConnection";
import {
  CONNECT_DEVICE_BUTTON,
  trackConnectDeviceButtonClicked,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { ConnectedView } from "./components/ConnectedView";
import { ConnectingView } from "./components/ConnectingView";
import { DiscoveringView } from "./components/DiscoveringView";
import type {
  ConnectNewDeviceErrorUIState,
  ConnectNewDeviceNonErrorUIState,
  ConnectNewDeviceViewProps,
} from "./types";
import { isErrorState } from "./utils/isErrorState";

function assertNever(value: never): never {
  throw new Error(`Unhandled connect new device state: ${JSON.stringify(value)}`);
}

type StepUIState = Exclude<
  ConnectNewDeviceNonErrorUIState,
  { type: typeof ConnectNewDeviceUIStateTypes.Done }
>;

// Done keeps a view up until the caller shows its next screen.
function toStepUIState(
  state: ConnectNewDeviceNonErrorUIState,
  skipsSuccessView?: boolean,
): StepUIState {
  if (state.type !== ConnectNewDeviceUIStateTypes.Done) return state;
  const type = skipsSuccessView
    ? ConnectNewDeviceUIStateTypes.Connecting
    : ConnectNewDeviceUIStateTypes.Connected;
  return { type, device: state.device };
}

function NonErrorStateView({
  state,
  isBehindErrorDialog,
  checkIsNewDevice,
  onDeviceNotFound,
}: Readonly<{
  state: StepUIState;
  isBehindErrorDialog: boolean;
  checkIsNewDevice: ConnectNewDeviceViewProps["checkIsNewDevice"];
  onDeviceNotFound?: () => void;
}>): React.ReactNode {
  switch (state.type) {
    case ConnectNewDeviceUIStateTypes.Discovering:
      return (
        <DiscoveringView
          devices={state.devices}
          showDeviceNotFound={state.showDeviceNotFound}
          onDeviceNotFound={onDeviceNotFound}
          isScanning={state.scanningTransports.length > 0}
          isBehindErrorDialog={isBehindErrorDialog}
          checkIsNewDevice={checkIsNewDevice}
        />
      );
    case ConnectNewDeviceUIStateTypes.Connecting:
      return (
        <ConnectingView
          device={state.device}
          isBehindErrorDialog={isBehindErrorDialog}
          isNewDevice={checkIsNewDevice(state.device)}
        />
      );
    case ConnectNewDeviceUIStateTypes.Connected:
      return (
        <ConnectedView
          device={state.device}
          isBehindErrorDialog={isBehindErrorDialog}
          isNewDevice={checkIsNewDevice(state.device)}
        />
      );
    case ConnectNewDeviceUIStateTypes.Terminated:
      return null;
    default:
      return assertNever(state);
  }
}

function ErrorStateView({
  state,
  checkIsNewDevice,
}: Readonly<{
  state: ConnectNewDeviceErrorUIState;
  checkIsNewDevice: ConnectNewDeviceViewProps["checkIsNewDevice"];
}>) {
  switch (state.type) {
    case ConnectNewDeviceUIStateTypes.DiscoveryError:
      return <TrackedDiscoveryErrorState state={state} />;
    case ConnectNewDeviceUIStateTypes.ConnectionError:
      return (
        <TrackedConnectionErrorState state={state} isNewDevice={checkIsNewDevice(state.device)} />
      );
    case ConnectNewDeviceUIStateTypes.UnknownError:
      return <TrackedUnknownErrorState state={state} />;
    default:
      return assertNever(state);
  }
}

export function ConnectNewDeviceView({
  state,
  lastNonErrorState,
  onDeviceNotFound,
  onCloseErrorDialog,
  checkIsNewDevice,
  skipsSuccessView,
}: Readonly<ConnectNewDeviceViewProps>) {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();
  const errorState = isErrorState(state) ? state : null;
  const nonErrorState = isErrorState(state) ? lastNonErrorState : state;
  const errorTitleId = useId();
  const stepState = toStepUIState(nonErrorState, skipsSuccessView);

  // The header close button, Escape and a click outside all close through onOpenChange.
  const onUserClosesErrorDialog = () => {
    if (errorState && errorState.type !== ConnectNewDeviceUIStateTypes.UnknownError) {
      trackConnectDeviceButtonClicked({
        sourceFlow,
        button: CONNECT_DEVICE_BUTTON.Close,
        subError: getConnectDeviceSubError(errorState.error),
        extraProperties: analyticsProperties,
      });
    }
    onCloseErrorDialog();
  };

  return (
    <div className="flex size-full bg-canvas" data-testid="connect-new-device">
      {/* The key restarts the fade-in at each new view. */}
      <NonErrorStateView
        key={stepState.type}
        state={stepState}
        isBehindErrorDialog={errorState !== null}
        checkIsNewDevice={checkIsNewDevice}
        onDeviceNotFound={onDeviceNotFound}
      />
      <Dialog
        open={errorState !== null}
        onOpenChange={isOpen => {
          if (!isOpen) onUserClosesErrorDialog();
        }}
      >
        <DialogContent aria-labelledby={errorTitleId} aria-describedby={undefined}>
          <DialogTitleIdProvider id={errorTitleId}>
            <DialogHeader density="compact" />
            <DialogBody className="px-24 pb-24" data-testid="connect-new-device-error-dialog">
              {errorState ? (
                <ErrorStateView state={errorState} checkIsNewDevice={checkIsNewDevice} />
              ) : null}
            </DialogBody>
          </DialogTitleIdProvider>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React, { useId } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { ConnectNewDeviceUIStateTypes } from "@ledgerhq/live-dmk-desktop";
import { DialogTitleIdProvider } from "@shared/ui-info-state/web";

import {
  ConnectionErrorState,
  DiscoveryErrorState,
  UnknownErrorState,
} from "LLD/components/DeviceConnection";
import { ConnectedView } from "./components/ConnectedView";
import { ConnectingView } from "./components/ConnectingView";
import { DiscoveringView } from "./components/DiscoveringView";
import type {
  ConnectNewDeviceErrorUIState,
  ConnectNewDeviceNonErrorUIState,
  ConnectNewDeviceViewProps,
} from "./types";
import type { AnimationTheme } from "./animations";
import { isErrorState } from "./utils/isErrorState";

function assertNever(value: never): never {
  throw new Error(`Unhandled connect new device state: ${JSON.stringify(value)}`);
}

function NonErrorStateView({
  state,
  theme,
  onDeviceNotFound,
}: Readonly<{
  state: ConnectNewDeviceNonErrorUIState;
  theme: AnimationTheme;
  onDeviceNotFound?: () => void;
}>): React.ReactNode {
  switch (state.type) {
    case ConnectNewDeviceUIStateTypes.Discovering:
      return (
        <DiscoveringView
          devices={state.devices}
          showDeviceNotFound={state.showDeviceNotFound}
          onDeviceNotFound={onDeviceNotFound}
          theme={theme}
        />
      );
    case ConnectNewDeviceUIStateTypes.Connecting:
      return <ConnectingView theme={theme} />;
    // Done keeps the success view until the caller shows its next screen.
    case ConnectNewDeviceUIStateTypes.Connected:
    case ConnectNewDeviceUIStateTypes.Done:
      return <ConnectedView deviceModelId={state.device.deviceModelId} theme={theme} />;
    case ConnectNewDeviceUIStateTypes.Terminated:
      return null;
    default:
      return assertNever(state);
  }
}

function ErrorStateView({ state }: Readonly<{ state: ConnectNewDeviceErrorUIState }>) {
  switch (state.type) {
    case ConnectNewDeviceUIStateTypes.DiscoveryError:
      return <DiscoveryErrorState state={state} />;
    case ConnectNewDeviceUIStateTypes.ConnectionError:
      return <ConnectionErrorState state={state} />;
    case ConnectNewDeviceUIStateTypes.UnknownError:
      return <UnknownErrorState />;
    default:
      return assertNever(state);
  }
}

export function ConnectNewDeviceView({
  state,
  lastNonErrorState,
  theme,
  onDeviceNotFound,
  onCloseErrorDialog,
}: Readonly<ConnectNewDeviceViewProps>) {
  const errorState = isErrorState(state) ? state : null;
  const nonErrorState = isErrorState(state) ? lastNonErrorState : state;
  const errorTitleId = useId();
  // Done shows the same success view as Connected, which must not restart its animation.
  const viewKey =
    nonErrorState.type === ConnectNewDeviceUIStateTypes.Done
      ? ConnectNewDeviceUIStateTypes.Connected
      : nonErrorState.type;

  return (
    <div className="flex size-full bg-canvas" data-testid="connect-new-device">
      {/* The key restarts the fade-in at each new view. */}
      <NonErrorStateView
        key={viewKey}
        state={nonErrorState}
        theme={theme}
        onDeviceNotFound={onDeviceNotFound}
      />
      <Dialog
        open={errorState !== null}
        onOpenChange={isOpen => {
          if (!isOpen) onCloseErrorDialog();
        }}
      >
        <DialogContent aria-labelledby={errorTitleId} aria-describedby={undefined}>
          <DialogTitleIdProvider id={errorTitleId}>
            <DialogHeader density="compact" onClose={onCloseErrorDialog} />
            <DialogBody className="px-24 pb-24" data-testid="connect-new-device-error-dialog">
              {errorState ? <ErrorStateView state={errorState} /> : null}
            </DialogBody>
          </DialogTitleIdProvider>
        </DialogContent>
      </Dialog>
    </div>
  );
}

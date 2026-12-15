import React from "react";
import { ConnectDeviceUIStateTypes } from "@ledgerhq/live-dmk-desktop";

import {
  TrackedConnectionErrorState,
  TrackedDiscoveryErrorState,
  TrackedUnknownErrorState,
} from "LLD/components/DeviceConnection";
import { ConnectedState } from "./components/ConnectedState";
import { ConnectingState } from "./components/ConnectingState";
import { DiscoveringState } from "./components/DiscoveringState";
import { LoadingState } from "./components/LoadingState";
import { NoKnownDeviceState } from "./components/NoKnownDeviceState";
import { WaitingForSelectedDeviceState } from "./components/WaitingForSelectedDeviceState";
import type { ConnectionViewModel } from "./useConnectionViewModel";

function assertNever(value: never): never {
  throw new Error(`Unhandled connect device state: ${JSON.stringify(value)}`);
}

export function ConnectionView({
  state,
  onConnectLedgerDevice,
  onBuyLedgerDevice,
}: Readonly<ConnectionViewModel>) {
  switch (state.type) {
    case ConnectDeviceUIStateTypes.Loading:
      return <LoadingState />;

    case ConnectDeviceUIStateTypes.NoKnownDevice:
      return (
        <NoKnownDeviceState
          onConnectLedgerDevice={onConnectLedgerDevice}
          onBuyLedgerDevice={onBuyLedgerDevice}
        />
      );

    case ConnectDeviceUIStateTypes.Discovering:
      return <DiscoveringState state={state} />;

    case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
      return <WaitingForSelectedDeviceState state={state} />;

    case ConnectDeviceUIStateTypes.DiscoveryError:
      return <TrackedDiscoveryErrorState state={state} />;

    case ConnectDeviceUIStateTypes.Connecting:
      return <ConnectingState state={state} />;

    case ConnectDeviceUIStateTypes.ConnectionError:
      return <TrackedConnectionErrorState state={state} />;

    case ConnectDeviceUIStateTypes.Connected:
      return <ConnectedState />;

    case ConnectDeviceUIStateTypes.UnknownError:
      return <TrackedUnknownErrorState state={state} />;

    default:
      return assertNever(state);
  }
}

import connectApp from "@ledgerhq/live-common/hw/connectApp";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { TRUSTCHAIN_APP_NAME } from "@ledgerhq/hw-ledger-key-ring-protocol";
import type { WithDevice } from "@ledgerhq/ledger-key-ring-protocol/types";
import { first, mergeMap } from "rxjs";

export const withDeviceOnLedgerSyncApp: WithDevice = (deviceId, options) => job =>
  connectApp()({
    deviceId,
    deviceName: null,
    request: { appName: TRUSTCHAIN_APP_NAME, allowPartialDependencies: false },
  }).pipe(
    first(event => event.type === "opened"),
    mergeMap(() => withDevice(deviceId, options)(job)),
  );

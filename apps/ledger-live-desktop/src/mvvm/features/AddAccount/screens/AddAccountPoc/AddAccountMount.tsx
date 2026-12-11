import React, { useCallback } from "react";
import { useDispatch, useStore } from "LLD/hooks/redux";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { AddAccount, type AddAccountExecutor } from "@features/flow-account-add";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import {
  buildDeviceInitializationInput,
  DeviceIntentExecutor,
  type InitializationInput,
} from "LLD/components/DeviceIntentExecutor";
import {
  addDiscoveredAccounts,
  completeOnSession,
  deriveOnSession,
  legacyScanRules,
  needsCompletion,
} from "~/config/account-data-setup";

const executor = DeviceIntentExecutor as AddAccountExecutor<InitializationInput, "debug">;

export function AddAccountMount({
  currency,
  onComplete,
  onCancel,
}: {
  readonly currency: CryptoCurrency;
  readonly onComplete: (count: number) => void;
  readonly onCancel: () => void;
}) {
  const dispatch = useDispatch();
  const store = useStore();
  const add = useCallback(
    (accounts: Parameters<typeof addDiscoveredAccounts>[0]) =>
      addDiscoveredAccounts(accounts, store.getState, dispatch),
    [dispatch, store],
  );
  const buildSetupInput = useCallback(
    () =>
      buildDeviceInitializationInput({
        appRequest: { appName: currency.managerAppName },
        flow: FlowName.addAccount,
        currencyName: currency.name,
      }),
    [currency],
  );

  return (
    <AddAccount
      currency={currency}
      sourceFlow="debug"
      awaitBalance
      onComplete={accounts => onComplete(accounts.length)}
      onCancel={onCancel}
      derive={deriveOnSession}
      complete={completeOnSession}
      needsCompletion={needsCompletion}
      add={add}
      Executor={executor}
      buildSetupInput={buildSetupInput}
      scanRules={legacyScanRules}
    />
  );
}

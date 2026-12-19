import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  type AddAccountFlowProps,
  type ConnectedAddAccountDevice,
  type SelectedDiscoveredAccount,
} from "@features/flow-account-add";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLD/components/DeviceIntentExecutor";
import {
  addDiscoveredAccounts,
  completeOnSession,
  deriveOnSession,
  legacyAccountsOf,
  legacyScanRules,
  needsCompletion,
} from "~/config/account-data-setup";
import { prepareCurrency } from "~/renderer/bridge/cache";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useOnDemandCurrencyCountervalues } from "~/renderer/hooks/useOnDemandCountervalues";
import { modularDialogSourceSelector } from "~/renderer/reducers/modularDialog";
import { counterValueCurrencySelector } from "~/renderer/reducers/settings";
import type { AddAccountOnExecutorProps } from "./types";

type Descriptor = SelectedDiscoveredAccount["descriptor"];

type Props = Omit<AddAccountFlowProps<InitializationInput, string>, "Executor" | "lock">;

function toDevice(connection: DeviceConnectionResult): ConnectedAddAccountDevice {
  return {
    modelId: dmkToLedgerDeviceIdMap[connection.connectedDevice.modelId],
    transport: connection.connectedDevice.type === "USB" ? "usb" : "ble",
  };
}

export function useAddAccountOnExecutorViewModel({
  currency,
  isToken,
  inline,
  onComplete,
  onAlreadyEmpty,
  onError,
}: AddAccountOnExecutorProps): Props {
  const dispatch = useDispatch();
  const store = useStore();
  const source = useSelector(modularDialogSourceSelector);
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const device = useMemo(() => ({ inline }), [inline]);
  const unmounted = useRef(false);

  useOnDemandCurrencyCountervalues(currency, counterValueCurrency);

  useEffect(() => {
    prepareCurrency(currency);
  }, [currency]);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);

  const legacyAccounts = useCallback(
    (descriptors: readonly Descriptor[]) => legacyAccountsOf(descriptors, store.getState),
    [store],
  );

  const add = useCallback(
    (accounts: readonly SelectedDiscoveredAccount[]) =>
      addDiscoveredAccounts(accounts, store.getState, dispatch),
    [dispatch, store],
  );

  const buildSetupInput = useCallback(
    () =>
      buildDeviceInitializationInput({
        appRequest: { currency },
        flow: FlowName.addAccount,
        currencyName: currency.name,
      }),
    [currency],
  );

  const handleComplete = useCallback(
    (accounts: readonly SelectedDiscoveredAccount[]) =>
      onComplete(legacyAccounts(accounts.map(({ descriptor }) => descriptor))),
    [legacyAccounts, onComplete],
  );

  const handleAlreadyEmpty = useCallback(
    (descriptor: Descriptor) => onAlreadyEmpty(legacyAccounts([descriptor])[0]),
    [legacyAccounts, onAlreadyEmpty],
  );

  const handleCancel = useCallback(() => {
    if (!unmounted.current) setDrawer();
  }, []);

  return useMemo(
    () => ({
      currency,
      sourceFlow: source,
      isToken,
      device,
      onComplete: handleComplete,
      onAlreadyEmpty: handleAlreadyEmpty,
      onCancel: handleCancel,
      onError,
      toDevice,
      derive: deriveOnSession,
      complete: completeOnSession,
      needsCompletion,
      add,
      buildSetupInput,
      scanRules: legacyScanRules,
    }),
    [
      add,
      buildSetupInput,
      currency,
      device,
      handleAlreadyEmpty,
      handleCancel,
      handleComplete,
      isToken,
      onError,
      source,
    ],
  );
}

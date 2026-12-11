import { useCallback, useEffect, useMemo, useRef } from "react";
import { track } from "@shared/analytics";
import {
  type AddAccountFlowProps,
  type ConnectedAddAccountDevice,
  type SelectedDiscoveredAccount,
} from "@features/flow-account-add";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { useDispatch, useSelector, useStore } from "~/context/hooks";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLM/components/DeviceIntentExecutor";
import useAnalytics from "LLM/hooks/useAnalytics";
import { AnalyticContexts } from "LLM/hooks/useAnalytics/enums";
import {
  addDiscoveredAccounts,
  completeOnSession,
  deriveOnSession,
  legacyAccountsOf,
  legacyScanRules,
  needsCompletion,
} from "~/config/account-data-setup";
import { prepareCurrency } from "~/bridge/cache";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { ScreenName } from "~/const";
import { modularDrawerSourceSelector } from "~/reducers/modularDrawer";
import { accountNameWithDefaultSelector, walletSelector } from "~/reducers/wallet";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../AddAccount/types";

type Descriptor = SelectedDiscoveredAccount["descriptor"];

export type Props = BaseComposite<
  StackNavigatorProps<NetworkBasedAddAccountNavigator, ScreenName.AddAccountOnExecutor>
>;

type FlowProps = Omit<AddAccountFlowProps<InitializationInput, string>, "Executor" | "lock">;

function toDevice(connection: DeviceConnectionResult): ConnectedAddAccountDevice {
  return {
    modelId: dmkToLedgerDeviceIdMap[connection.connectedDevice.modelId],
    transport: connection.connectedDevice.type === "USB" ? "usb" : "ble",
  };
}

export function useAddAccountOnExecutorViewModel({ route, navigation }: Props): FlowProps {
  const params = route.params;
  const { createTokenAccount = false, onCloseNavigation } = params;
  const currency =
    params.currency.type === "TokenCurrency"
      ? getCryptoCurrencyById(params.currency.parentCurrencyId)
      : params.currency;
  const dispatch = useDispatch();
  const store = useStore();
  const source = useSelector(modularDrawerSourceSelector);
  const device = useMemo(() => ({ inline: false }), []);
  const unmounted = useRef(false);
  const { analyticsMetadata } = useAnalytics(
    AnalyticContexts.AddAccounts,
    undefined,
    NEW_ADD_ACCOUNT_FLOW,
  );

  useEffect(() => {
    prepareCurrency(currency);
  }, [currency]);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);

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

  const leave = useCallback(() => {
    if (unmounted.current) return;
    onCloseNavigation?.();
    navigation.goBack();
  }, [navigation, onCloseNavigation]);

  const handleComplete = useCallback(
    (accounts: readonly SelectedDiscoveredAccount[]) => {
      const accountsToAdd = legacyAccountsOf(
        accounts.map(({ descriptor }) => descriptor),
        store.getState,
      );
      navigation.replace(ScreenName.AddAccountsSuccess, {
        ...params,
        currency: params.currency,
        accountsToAdd,
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      });
      const addedMetadata = analyticsMetadata.AccountsFound?.onAccountsAdded;
      if (addedMetadata) {
        track(addedMetadata.eventName, {
          ...addedMetadata.payload,
          currency: currency.name,
          amount: accountsToAdd.length,
        });
      }
    },
    [analyticsMetadata, currency.name, navigation, params, store],
  );

  const handleAlreadyEmpty = useCallback(
    (descriptor: Descriptor) => {
      const [emptyAccount] = legacyAccountsOf([descriptor], store.getState);
      if (!emptyAccount) {
        leave();
        return;
      }
      navigation.replace(ScreenName.AddAccountsWarning, {
        ...params,
        emptyAccount,
        emptyAccountName: accountNameWithDefaultSelector(
          walletSelector(store.getState()),
          emptyAccount,
        ),
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      });
    },
    [leave, navigation, params, store],
  );

  return useMemo(
    () => ({
      currency,
      sourceFlow: source,
      isToken: createTokenAccount,
      device,
      onComplete: handleComplete,
      onAlreadyEmpty: handleAlreadyEmpty,
      onCancel: leave,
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
      createTokenAccount,
      currency,
      device,
      handleAlreadyEmpty,
      handleComplete,
      leave,
      source,
    ],
  );
}

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { track } from "@shared/analytics";
import {
  type AddAccountFlowProps,
  type CannotAddReason,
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
  syncDiscoveredAccounts,
} from "~/config/account-data-setup";
import { prepareCurrency } from "~/bridge/cache";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { ScreenName } from "~/const";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import { modularDrawerSourceSelector } from "~/reducers/modularDrawer";
import { accountNameWithDefaultSelector, walletSelector } from "~/reducers/wallet";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../AddAccount/types";
import { getCustomAddAccountFlow } from "../../utils/customAddAccountFlow";
import { leaveExecutorScreen } from "../../utils/leaveExecutorScreen";

type Descriptor = SelectedDiscoveredAccount["descriptor"];

export type Props = BaseComposite<
  StackNavigatorProps<NetworkBasedAddAccountNavigator, ScreenName.AddAccountOnExecutor>
>;

type FlowProps = Omit<AddAccountFlowProps<InitializationInput, string>, "Executor" | "lock">;

type Model = {
  readonly isReady: boolean;
  readonly headerHeight: number;
  readonly flow: FlowProps;
};

const ignoreFailure = () => undefined;

function toDevice(connection: DeviceConnectionResult): ConnectedAddAccountDevice {
  return {
    modelId: dmkToLedgerDeviceIdMap[connection.connectedDevice.modelId],
    transport: connection.connectedDevice.type === "USB" ? "usb" : "ble",
  };
}

export function useAddAccountOnExecutorViewModel({ route, navigation }: Props): Model {
  const params = route.params;
  const { createTokenAccount = false, onCloseNavigation } = params;
  const currency =
    params.currency.type === "TokenCurrency"
      ? getCryptoCurrencyById(params.currency.parentCurrencyId)
      : params.currency;
  const dispatch = useDispatch();
  const store = useStore();
  const source = useSelector(modularDrawerSourceSelector);
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const headerHeight = useHeaderHeight();
  const device = useMemo(() => ({ inline: false }), []);
  const unmounted = useRef(false);
  const handedOffToOnboarding = useRef(false);
  const { analyticsMetadata } = useAnalytics(
    AnalyticContexts.AddAccounts,
    undefined,
    NEW_ADD_ACCOUNT_FLOW,
  );

  useEffect(() => {
    prepareCurrency(currency).catch(ignoreFailure);
  }, [currency]);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);

  const executorSlot = getCustomAddAccountFlow(currency)?.addAccountExecutor;
  const onboarding = executorSlot?.onboarding;

  const add = useCallback(
    async (accounts: readonly SelectedDiscoveredAccount[]) => {
      if (!onboarding) return addDiscoveredAccounts(accounts, store.getState, dispatch);
      const synced = await syncDiscoveredAccounts(accounts, store.getState);
      if (synced.some(onboarding.needsOnboarding)) {
        if (unmounted.current) throw new Error("The screen closed before the onboarding handoff");
        handedOffToOnboarding.current = true;
        onboarding.onboard({ navigation, accountsToAdd: synced, currency });
        return { added: 0 };
      }
      return addDiscoveredAccounts(accounts, store.getState, dispatch, synced);
    },
    [currency, dispatch, navigation, onboarding, store],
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
    onCloseNavigation?.();
    if (unmounted.current) return;
    navigation.goBack();
  }, [navigation, onCloseNavigation]);

  useFocusEffect(
    useCallback(() => {
      if (!readOnlyModeEnabled) return;
      onCloseNavigation?.();
      navigation.getParent()?.goBack();
    }, [readOnlyModeEnabled, onCloseNavigation, navigation]),
  );

  const handleComplete = useCallback(
    (accounts: readonly SelectedDiscoveredAccount[]) => {
      if (handedOffToOnboarding.current) return;
      const accountsToAdd = legacyAccountsOf(
        accounts.map(({ descriptor }) => descriptor),
        store.getState,
      );
      if (!unmounted.current) {
        leaveExecutorScreen(navigation, {
          screen: ScreenName.AddAccountsSuccess,
          params: {
            ...params,
            currency: params.currency,
            accountsToAdd,
            addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
          },
        });
      }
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
      if (unmounted.current) return;
      leaveExecutorScreen(navigation, {
        screen: ScreenName.AddAccountsWarning,
        params: {
          ...params,
          emptyAccount,
          emptyAccountName: accountNameWithDefaultSelector(
            walletSelector(store.getState()),
            emptyAccount,
          ),
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        },
      });
    },
    [leave, navigation, params, store],
  );

  const handleCannotAdd = useCallback(
    (cannotAddMessage: string, cannotAddReason?: CannotAddReason) => {
      if (unmounted.current) return;
      leaveExecutorScreen(navigation, {
        screen: ScreenName.AddAccountsWarning,
        params: {
          ...params,
          currency,
          cannotAddMessage,
          cannotAddReason,
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        },
      });
    },
    [currency, navigation, params],
  );

  const flow = useMemo(
    () => ({
      currency,
      sourceFlow: source,
      isToken: createTokenAccount,
      device,
      ConnectedIntro: executorSlot?.ConnectedIntro,
      continueVariant: executorSlot?.continueVariant,
      onComplete: handleComplete,
      onAlreadyEmpty: handleAlreadyEmpty,
      onCannotAdd: handleCannotAdd,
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
      executorSlot,
      handleAlreadyEmpty,
      handleCannotAdd,
      handleComplete,
      leave,
      source,
    ],
  );

  return { isReady: !readOnlyModeEnabled, headerHeight, flow };
}

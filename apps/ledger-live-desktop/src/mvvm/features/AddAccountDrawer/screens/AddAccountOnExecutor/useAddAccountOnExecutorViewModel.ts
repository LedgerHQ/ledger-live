import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  type AddAccountFlowProps,
  type ConnectedAddAccountDevice,
  type SelectedDiscoveredAccount,
} from "@features/flow-account-add";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { useCalculateCountervalueCallback } from "@features/platform-market-countervalues";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { formatAddress } from "@ledgerhq/live-common/utils/addressUtils";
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
  readDiscoveredAccount,
  syncDiscoveredAccounts,
} from "~/config/account-data-setup";
import { themeSelector } from "~/renderer/actions/general";
import { openModal } from "~/renderer/actions/modals";
import { isModalOpened } from "~/renderer/reducers/modals";
import { prepareCurrency } from "~/renderer/bridge/cache";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useOnDemandCurrencyCountervalues } from "~/renderer/hooks/useOnDemandCountervalues";
import { modularDialogSourceSelector } from "~/renderer/reducers/modularDialog";
import {
  counterValueCurrencySelector,
  discreetModeSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import type { AddAccountOnExecutorProps } from "./types";

type Descriptor = SelectedDiscoveredAccount["descriptor"];

type FlowProps = Omit<AddAccountFlowProps<InitializationInput, string>, "Executor" | "lock">;

type Model = {
  readonly flow: FlowProps;
  readonly theme: ReturnType<typeof themeSelector>;
  readonly pageVisible: boolean;
  readonly onPageVisibleChange: (pageVisible: boolean) => void;
};

function toSessionDevice(connection: DeviceConnectionResult): Device {
  return {
    deviceId: connection.compatDeviceId,
    deviceName: connection.compatDeviceName,
    modelId: dmkToLedgerDeviceIdMap[connection.connectedDevice.modelId],
    wired: connection.compatDeviceWired,
  };
}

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
  onCannotAdd,
  onOnboarded,
  onOnboard,
  addAccountFlow,
}: AddAccountOnExecutorProps): Model {
  const dispatch = useDispatch();
  const store = useStore();
  const source = useSelector(modularDialogSourceSelector);
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const theme = useSelector(themeSelector);
  const [pageVisible, setPageVisible] = useState(false);
  const [modalTookOver, setModalTookOver] = useState(false);
  const device = useMemo(() => ({ inline }), [inline]);
  const unmounted = useRef(false);
  const onboarding = addAccountFlow?.onboarding;
  const continueVariant = addAccountFlow?.continueVariant;
  const ConnectedIntro = addAccountFlow?.ConnectedIntro;
  // The selected accounts a family modal takes over, set by `add` and read by `onComplete`.
  const handoff = useRef<Account[] | null>(null);
  // The device the scan ran on, so a family modal targets it and not whichever device is current.
  const sessionDevice = useRef<Device | null>(null);
  // Where an inline flow stands with the family modal: closing it unfinished must close the drawer.
  const modalPhase = useRef<"idle" | "awaiting" | "open">("idle");
  const onboardingModal = onboarding && "modal" in onboarding ? onboarding.modal : undefined;
  const modalOpen = useSelector(state =>
    onboardingModal ? isModalOpened(state, onboardingModal) : false,
  );

  useOnDemandCurrencyCountervalues(currency, counterValueCurrency);
  const toCountervalue = useCalculateCountervalueCallback({ to: counterValueCurrency });
  const locale = useSelector(localeSelector);
  const discreet = useSelector(discreetModeSelector);

  useEffect(() => {
    prepareCurrency(currency);
  }, [currency]);

  const readAccount = useCallback(
    (descriptor: Descriptor, signal: AbortSignal) =>
      readDiscoveredAccount(descriptor, store.getState, dispatch, signal),
    [dispatch, store],
  );

  const formatAccount = useCallback<NonNullable<FlowProps["formatAccount"]>>(
    ({ address, balance }) => {
      const amount = new BigNumber(balance);
      const countervalue = toCountervalue(currency, amount);
      const options = { showCode: true, locale, discreet };
      return {
        address: formatAddress(address),
        amount: formatCurrencyUnit(currency.units[0], amount, options),
        countervalue: countervalue
          ? formatCurrencyUnit(counterValueCurrency.units[0], countervalue, options)
          : undefined,
      };
    },
    [counterValueCurrency, currency, discreet, locale, toCountervalue],
  );

  useEffect(() => {
    if (modalPhase.current === "awaiting" && modalOpen) {
      modalPhase.current = "open";
    } else if (modalPhase.current === "open" && !modalOpen) {
      modalPhase.current = "idle";
      if (!unmounted.current) setDrawer();
    }
  }, [modalOpen]);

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
    async (accounts: readonly SelectedDiscoveredAccount[]) => {
      if (onboarding) {
        const synced = await syncDiscoveredAccounts(accounts, store.getState);
        if (synced.some(account => onboarding.gate(account) !== null)) {
          if (!sessionDevice.current)
            throw new Error("No device connected to onboard the accounts");
          handoff.current = synced;
          return { added: 0 };
        }
        return addDiscoveredAccounts(accounts, store.getState, dispatch, synced);
      }
      return addDiscoveredAccounts(accounts, store.getState, dispatch);
    },
    [dispatch, onboarding, store],
  );

  const rememberDevice = useCallback((connection: DeviceConnectionResult) => {
    sessionDevice.current = toSessionDevice(connection);
    return toDevice(connection);
  }, []);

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
    (accounts: readonly SelectedDiscoveredAccount[]) => {
      const selectedAccounts = handoff.current;
      if (onboarding && selectedAccounts) {
        handoff.current = null;
        if (unmounted.current) return;
        if ("Step" in onboarding) {
          onOnboard?.(selectedAccounts, sessionDevice.current ?? undefined);
          return;
        }
        setModalTookOver(true);
        if (onOnboarded) {
          modalPhase.current = "awaiting";
        } else {
          setDrawer();
        }
        dispatch(
          openModal(onboarding.modal, {
            currency,
            selectedAccounts,
            editedNames: {},
            sessionDevice: sessionDevice.current ?? undefined,
            onAccountsAdded: onOnboarded
              ? accounts => {
                  modalPhase.current = "idle";
                  onOnboarded(accounts);
                }
              : undefined,
          }),
        );
        return;
      }
      onComplete(legacyAccounts(accounts.map(({ descriptor }) => descriptor)));
    },
    [currency, dispatch, legacyAccounts, onComplete, onOnboard, onOnboarded, onboarding],
  );

  const handleAlreadyEmpty = useCallback(
    (descriptor: Descriptor) => onAlreadyEmpty(legacyAccounts([descriptor])[0]),
    [legacyAccounts, onAlreadyEmpty],
  );

  const handleCancel = useCallback(() => {
    if (!unmounted.current) setDrawer();
  }, []);

  const flow = useMemo(
    () => ({
      currency,
      sourceFlow: source,
      isToken,
      device,
      onComplete: handleComplete,
      onAlreadyEmpty: handleAlreadyEmpty,
      onCannotAdd,
      onCancel: handleCancel,
      toDevice: rememberDevice,
      derive: deriveOnSession,
      complete: completeOnSession,
      needsCompletion,
      add,
      buildSetupInput,
      scanRules: legacyScanRules,
      continueVariant,
      ConnectedIntro,
      readAccount,
      formatAccount,
    }),
    [
      add,
      buildSetupInput,
      ConnectedIntro,
      continueVariant,
      currency,
      device,
      formatAccount,
      handleAlreadyEmpty,
      handleCancel,
      handleComplete,
      isToken,
      onCannotAdd,
      readAccount,
      rememberDevice,
      source,
    ],
  );

  return {
    flow,
    theme,
    pageVisible: pageVisible && !modalTookOver,
    onPageVisibleChange: setPageVisible,
  };
}

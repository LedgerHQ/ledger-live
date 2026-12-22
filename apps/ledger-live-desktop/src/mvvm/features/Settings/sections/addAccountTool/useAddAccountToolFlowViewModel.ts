import { useCallback, useEffect } from "react";
import BigNumber from "bignumber.js";
import {
  CryptoCurrencyIdSchema,
  findCryptoCurrencyById,
  type CryptoCurrency,
} from "@domain/entity-currency-crypto";
import type { AddAccountToolFlowProps } from "@features/flow-settings-debug/web";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { useDispatch, useStore } from "LLD/hooks/redux";
import { buildDeviceInitializationInput } from "LLD/components/DeviceIntentExecutor";
import { prepareCurrency } from "~/renderer/bridge/cache";
import {
  addDiscoveredAccounts,
  completeOnSession,
  deriveOnSession,
  legacyScanRules,
  needsCompletion,
  readDiscoveredBalances,
} from "~/config/account-data-setup";

export function useAddAccountToolFlowViewModel({
  currencyId,
  onComplete,
  onCancel,
}: AddAccountToolFlowProps) {
  const dispatch = useDispatch();
  const store = useStore();

  const parsed = CryptoCurrencyIdSchema.safeParse(currencyId);
  const currency: CryptoCurrency | undefined = parsed.success
    ? findCryptoCurrencyById(parsed.data)
    : undefined;

  useEffect(() => {
    if (currency) prepareCurrency(currency);
  }, [currency]);

  const handleComplete = useCallback(
    (accounts: readonly unknown[]) => onComplete(accounts.length),
    [onComplete],
  );

  const readBalance = useCallback(
    async (descriptor: Parameters<typeof readDiscoveredBalances>[0], signal: AbortSignal) => {
      if (!currency) return "";
      const [native] = await readDiscoveredBalances(descriptor, dispatch, signal);
      return formatCurrencyUnit(currency.units[0], new BigNumber(native?.balance ?? 0), {
        showCode: true,
      });
    },
    [currency, dispatch],
  );

  const add = useCallback(
    (accounts: Parameters<typeof addDiscoveredAccounts>[0]) =>
      addDiscoveredAccounts(accounts, store.getState, dispatch),
    [dispatch, store],
  );

  const buildSetupInput = useCallback(
    () =>
      buildDeviceInitializationInput({
        appRequest: { currency },
        flow: FlowName.addAccount,
        currencyName: currency?.name,
      }),
    [currency],
  );

  return {
    currency,
    readBalance,
    onComplete: handleComplete,
    onCancel,
    derive: deriveOnSession,
    complete: completeOnSession,
    needsCompletion,
    add,
    buildSetupInput,
    scanRules: legacyScanRules,
  };
}

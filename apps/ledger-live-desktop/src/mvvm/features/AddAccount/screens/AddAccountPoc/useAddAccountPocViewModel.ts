import { useCallback, useMemo, useState } from "react";
import { CryptoCurrencyIdSchema, findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";
import type { AddAccountPocCurrency } from "./AddAccountPocView";

export function useAddAccountPocViewModel() {
  const currencies = useMemo<readonly AddAccountPocCurrency[]>(
    () =>
      listSupportedCurrencies().flatMap(({ id, name }) => {
        const parsed = CryptoCurrencyIdSchema.safeParse(id);
        return parsed.success ? [{ id: parsed.data, name }] : [];
      }),
    [],
  );
  const [currencyId, setCurrencyId] = useState<AddAccountPocCurrency["id"]>();
  const [addedCount, setAddedCount] = useState<number | undefined>();
  const currency = currencyId ? findCryptoCurrencyById(currencyId) : undefined;
  const onCurrency = useCallback((next: AddAccountPocCurrency["id"]) => {
    setAddedCount(undefined);
    setCurrencyId(next || undefined);
  }, []);
  const onLeave = useCallback(() => {
    setCurrencyId(undefined);
  }, []);
  const onComplete = useCallback((count: number) => {
    setAddedCount(count);
    setCurrencyId(undefined);
  }, []);
  const onCancel = useCallback(() => {
    setCurrencyId(undefined);
  }, []);

  return {
    currency,
    onComplete,
    onCancel,
    view: {
      currencies,
      currencyId,
      addedCount,
      onCurrency,
      onLeave,
    },
  };
}

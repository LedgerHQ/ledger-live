import { use, useEffect, useState } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import {
  assertCurrencyNotRegionRestricted,
  hasCurrencyRegionCheck,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import { CurrencyRegionRestrictedError } from "@ledgerhq/live-common/errors";
import { useDispatch } from "LLD/hooks/redux";
import { setDrawer } from "~/renderer/drawers/Provider";
import { openCurrencyRegionRestrictedDialog } from "LLD/features/CurrencyRegionRestrictedDialog/currencyRegionRestrictedDialog";

export type AddAccountRegionGateStatus = "checking" | "allowed" | "restricted";

type SettledGate = { currencyId: string; status: "allowed" | "restricted" };

export function useAddAccountRegionGate(currency: CryptoCurrency): AddAccountRegionGateStatus {
  const dispatch = useDispatch();
  const needsCheck = use(hasCurrencyRegionCheck(currency));
  const [settled, setSettled] = useState<SettledGate>();

  useEffect(() => {
    if (!needsCheck) return;
    let cancelled = false;
    assertCurrencyNotRegionRestricted(currency).then(
      () => {
        if (!cancelled) setSettled({ currencyId: currency.id, status: "allowed" });
      },
      error => {
        if (cancelled) return;
        if (!(error instanceof CurrencyRegionRestrictedError)) {
          setSettled({ currencyId: currency.id, status: "allowed" });
          return;
        }
        setSettled({ currencyId: currency.id, status: "restricted" });
        setDrawer();
        dispatch(
          openCurrencyRegionRestrictedDialog({
            currencyId: currency.id,
            currencyName: currency.name,
          }),
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [currency, needsCheck, dispatch]);

  if (!needsCheck) return "allowed";
  return settled?.currencyId === currency.id ? settled.status : "checking";
}

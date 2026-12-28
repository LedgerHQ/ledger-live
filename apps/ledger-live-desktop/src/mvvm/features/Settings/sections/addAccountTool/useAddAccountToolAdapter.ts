import { useMemo } from "react";
import { CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import type { AddAccountToolPort } from "@features/flow-settings-debug/web";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";

/** The Add Account tool's port on desktop: every supported currency the flow can run. */
export function useAddAccountToolAdapter(): AddAccountToolPort {
  return useMemo(
    () => ({
      currencies: listSupportedCurrencies().flatMap(({ id, name }) =>
        CryptoCurrencyIdSchema.safeParse(id).success ? [{ id, name }] : [],
      ),
    }),
    [],
  );
}

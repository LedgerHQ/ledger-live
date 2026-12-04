import React, { Suspense, useMemo, type ComponentType } from "react";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { AccountIdSchema, accountsSlice } from "@domain/entity-account";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  CoinUIErrorBoundary,
  useCoinUI,
  type CoinUI,
  type CoinUIAccountProps,
} from "@features/platform-coin-ui";
import { useSelector } from "~/context/hooks";
import type { State } from "~/reducers/types";

const { selectAccountUUIDByLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

type LegacyAccountProps = {
  account: AccountLike | null | undefined;
  parentAccount?: Account | null;
};

const LEGACY_PROP_KEYS: ReadonlySet<string> = new Set(["account", "parentAccount"]);

function omitLegacyProps<P extends object>(props: LegacyAccountProps & P): P;
function omitLegacyProps(props: object): object {
  return Object.fromEntries(Object.entries(props).filter(([key]) => !LEGACY_PROP_KEYS.has(key)));
}

/** Crosses a legacy account over to the coin UI contract; undefined until the account entries know it. */
export function useCoinUIAccountProps(
  account: AccountLike | null | undefined,
  parentAccount?: Account | null,
): CoinUIAccountProps | undefined {
  const mainAccountId = account?.type === "TokenAccount" ? parentAccount?.id : account?.id;
  const legacyId = AccountIdSchema.safeParse(mainAccountId);
  const accountUUID = useSelector((state: State) =>
    legacyId.success ? selectAccountUUIDByLegacyId(state, legacyId.data) : undefined,
  );
  const tokenId = CryptoOrTokenCurrencyIdSchema.safeParse(
    account?.type === "TokenAccount" ? account.token.id : undefined,
  );
  const tokenIdValue = tokenId.success ? tokenId.data : undefined;

  return useMemo(
    () => (accountUUID ? { accountUUID, tokenId: tokenIdValue } : undefined),
    [accountUUID, tokenIdValue],
  );
}

/** Plugs a family's coin UI slot into a legacy family map: loads the family lazily, renders nothing until the account and the slot are known. */
export function fromCoinUI<P extends object = object>(
  family: string,
  pickSlot: (coinUI: CoinUI) => ComponentType<CoinUIAccountProps & P> | undefined,
): (props: LegacyAccountProps & NoInfer<P>) => React.JSX.Element | null {
  function Resolved(props: CoinUIAccountProps & P) {
    const Slot = pickSlot(useCoinUI(family));
    return Slot ? <Slot {...props} /> : null;
  }

  function FromCoinUI(props: LegacyAccountProps & P) {
    const coinUIProps = useCoinUIAccountProps(props.account, props.parentAccount);
    return coinUIProps ? (
      <CoinUIErrorBoundary>
        <Suspense fallback={null}>
          <Resolved {...omitLegacyProps<P>(props)} {...coinUIProps} />
        </Suspense>
      </CoinUIErrorBoundary>
    ) : null;
  }
  FromCoinUI.displayName = `fromCoinUI(${family})`;
  return FromCoinUI;
}

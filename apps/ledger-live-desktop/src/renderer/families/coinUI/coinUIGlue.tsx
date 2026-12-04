import React, { useMemo, type ComponentType } from "react";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { AccountIdSchema, accountsSlice } from "@domain/entity-account";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { useSelector } from "LLD/hooks/redux";
import type { State } from "~/renderer/reducers";

const { selectAccountUUIDByLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

type LegacyAccountProps = {
  account: AccountLike | null | undefined;
  parentAccount?: Account | null;
};

const LEGACY_PROP_KEYS: ReadonlySet<string> = new Set(["account", "parentAccount", "counterValue"]);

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

/** Plugs a slot written on the coin UI contract into a legacy slot; renders nothing until the account is known. */
export function fromCoinUI<P extends object>(
  Slot: ComponentType<CoinUIAccountProps & P>,
): (props: LegacyAccountProps & NoInfer<P>) => React.JSX.Element | null {
  function FromCoinUI(props: LegacyAccountProps & P) {
    const coinUIProps = useCoinUIAccountProps(props.account, props.parentAccount);
    return coinUIProps ? <Slot {...omitLegacyProps<P>(props)} {...coinUIProps} /> : null;
  }
  FromCoinUI.displayName = `fromCoinUI(${Slot.displayName ?? Slot.name})`;
  return FromCoinUI;
}

/** The hook counterpart of `fromCoinUI`, for function slots; the slot hook gets `undefined` until the account is known. */
export function hookFromCoinUI<R, P extends object = object>(
  useSlot: (coinUIProps: CoinUIAccountProps | undefined, slotProps: P) => R,
): (props: LegacyAccountProps & P) => R {
  return function useFromCoinUI(props) {
    return useSlot(useCoinUIAccountProps(props.account, props.parentAccount), props);
  };
}

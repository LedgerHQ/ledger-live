import React from "react";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { render, renderHook, screen } from "tests/testSetup";
import { fromCoinUI, hookFromCoinUI, useCoinUIAccountProps } from "./coinUIGlue";

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const mainAccount = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const tokenAccount = genTokenAccount(0, mainAccount, mockTokenCurrency());
const initialState = {
  accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
};

describe("coinUIGlue", () => {
  it("crosses a main account over to its accountUUID", () => {
    const { result } = renderHook(() => useCoinUIAccountProps(mainAccount), { initialState });

    expect(result.current).toEqual({ accountUUID: entry.accountUUID, tokenId: undefined });
  });

  it("crosses a token account over to its parent accountUUID and its token", () => {
    const { result } = renderHook(() => useCoinUIAccountProps(tokenAccount, mainAccount), {
      initialState,
    });

    expect(result.current).toEqual({
      accountUUID: entry.accountUUID,
      tokenId: tokenAccount.token.id,
    });
  });

  it("knows nothing of an account the entries do not list", () => {
    const { result } = renderHook(() => useCoinUIAccountProps(mainAccount));

    expect(result.current).toBeUndefined();
  });

  it("renders a slot with the coin UI props, and nothing until they are known", () => {
    const Slot = ({ accountUUID, label }: CoinUIAccountProps & { label: string }) => (
      <span>{`${label} ${accountUUID}`}</span>
    );
    const Wrapped = fromCoinUI(Slot);

    const { unmount } = render(<Wrapped account={mainAccount} label="slot" />);
    expect(screen.queryByText(/slot/)).not.toBeInTheDocument();
    unmount();

    render(<Wrapped account={mainAccount} label="slot" />, { initialState });
    expect(screen.getByText(`slot ${entry.accountUUID}`)).toBeInTheDocument();
  });

  it("keeps the legacy props away from the slot", () => {
    const Slot = (props: CoinUIAccountProps & { label: string }) => (
      <span>{`props ${Object.keys(props).sort().join(",")}`}</span>
    );
    const Wrapped = fromCoinUI(Slot);
    const legacyProps = { account: mainAccount, parentAccount: null, counterValue: {}, label: "x" };

    render(<Wrapped {...legacyProps} />, { initialState });

    expect(screen.getByText("props accountUUID,label,tokenId")).toBeInTheDocument();
  });

  it("hands a slot hook undefined until the account is known", () => {
    const useSlot = hookFromCoinUI((coinUIProps: CoinUIAccountProps | undefined) => coinUIProps);

    const unknown = renderHook(() => useSlot({ account: mainAccount }));
    const known = renderHook(() => useSlot({ account: mainAccount }), { initialState });

    expect(unknown.result.current).toBeUndefined();
    expect(known.result.current?.accountUUID).toBe(entry.accountUUID);
  });
});

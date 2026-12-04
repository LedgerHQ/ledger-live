import React from "react";
import { Text } from "react-native";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import type { CoinUI, CoinUIAccountProps } from "@features/platform-coin-ui";
import { act, render, renderHook, screen } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { fromCoinUI, useCoinUIAccountProps } from "./coinUIGlue";

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const mainAccount = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const tokenAccount = genTokenAccount(0, mainAccount, mockTokenCurrency());
const knownEntries = (state: State): State => ({
  ...state,
  accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
});

describe("useCoinUIAccountProps", () => {
  it("crosses a main account over to its accountUUID", () => {
    const { result } = renderHook(() => useCoinUIAccountProps(mainAccount), {
      overrideInitialState: knownEntries,
    });

    expect(result.current).toEqual({ accountUUID: entry.accountUUID, tokenId: undefined });
  });

  it("crosses a token account over to its parent accountUUID and its token", () => {
    const { result } = renderHook(() => useCoinUIAccountProps(tokenAccount, mainAccount), {
      overrideInitialState: knownEntries,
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
});

describe("fromCoinUI", () => {
  const Slot = ({ accountUUID, discreetMode }: CoinUIAccountProps & { discreetMode: boolean }) => (
    <Text>{`slot ${accountUUID} discreet=${discreetMode}`}</Text>
  );
  const Wrapped = fromCoinUI<{ discreetMode: boolean }>(
    "tron",
    coinUI => coinUI.accountDetail?.BalanceSummary,
  );
  const renderWrapped = (loaded: () => Promise<CoinUI>, state = knownEntries) =>
    render(<Wrapped account={mainAccount} discreetMode />, {
      overrideInitialState: state,
      coinUILoaders: { tron: loaded },
    });
  const loading = (coinUI: CoinUI) => () => Promise.resolve(coinUI);

  it("renders the loaded slot with the coin UI props and the slot props", async () => {
    renderWrapped(loading({ accountDetail: { BalanceSummary: Slot } }));

    expect(await screen.findByText(`slot ${entry.accountUUID} discreet=true`)).toBeVisible();
  });

  it("renders nothing while the account entries do not know the account", async () => {
    renderWrapped(loading({ accountDetail: { BalanceSummary: Slot } }), state => state);
    await act(async () => undefined);

    expect(screen.queryByText(/slot/)).toBeNull();
  });

  it("renders nothing when the family fills no such slot", async () => {
    renderWrapped(loading({ accountDetail: {} }));
    await act(async () => undefined);

    expect(screen.queryByText(/slot/)).toBeNull();
  });

  it("keeps the legacy props away from the slot", async () => {
    const PropsSlot = (props: CoinUIAccountProps & { discreetMode: boolean }) => (
      <Text>{`props ${Object.keys(props).sort().join(",")}`}</Text>
    );
    renderWrapped(loading({ accountDetail: { BalanceSummary: PropsSlot } }));

    expect(await screen.findByText("props accountUUID,discreetMode,tokenId")).toBeVisible();
  });

  it("renders nothing when the family fails to load, then loads it again on a remount", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const loader = jest
      .fn<Promise<CoinUI>, []>()
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockResolvedValue({ accountDetail: { BalanceSummary: Slot } });
    const { rerender } = renderWrapped(loader);
    await act(async () => undefined);

    expect(screen.queryByText(/slot/)).toBeNull();
    expect(warn).toHaveBeenCalled();

    rerender(<Wrapped key="remounted" account={mainAccount} discreetMode />);

    expect(await screen.findByText(`slot ${entry.accountUUID} discreet=true`)).toBeVisible();
    warn.mockRestore();
  });
});

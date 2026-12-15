import { renderHook } from "tests/testSetup";
import type { Account, AccountLike, SwapOperation } from "@ledgerhq/types-live";
import { useAutoOpenSwapDialog } from "./useAutoOpenSwapDialog";
import {
  closeSwapTransactionStatusDialog,
  selectIsSwapTransactionStatusDialogOpen,
  selectSwapTransactionStatusDialogParams,
} from "LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog";

const makeEntry = (swapId: string, receiverAccountId = "eth"): SwapOperation =>
  ({ swapId, provider: "oneinchfusion", receiverAccountId }) as unknown as SwapOperation;

const makeAccount = (swapIds: string[]): Account =>
  ({
    type: "Account",
    id: "eth",
    swapHistory: swapIds.map(swapId => makeEntry(swapId)),
    subAccounts: [],
  }) as unknown as Account;

const makeAccountWithTokenEntry = (swapId: string): Account =>
  ({
    ...makeAccount([]),
    subAccounts: [{ type: "TokenAccount", id: "usdc", swapHistory: [makeEntry(swapId, "usdc")] }],
  }) as unknown as Account;

type Props = { swapId: string | undefined; accounts: AccountLike[] };

const renderAutoOpen = (swapId: string | undefined, accounts: AccountLike[]) =>
  renderHook((props: Props) => useAutoOpenSwapDialog(props.swapId, props.accounts), {
    initialProps: { swapId, accounts },
  });

describe("useAutoOpenSwapDialog", () => {
  it("opens the dialog for the saved swap before its operation is synced", () => {
    const { store } = renderAutoOpen("swap-1", [makeAccount(["swap-0", "swap-1"])]);

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(true);
    expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
      swapId: "swap-1",
      provider: "oneinchfusion",
    });
  });

  it("opens the dialog for a swap saved on a token account", () => {
    const { store } = renderAutoOpen("swap-1", [makeAccountWithTokenEntry("swap-1")]);

    expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
      swapId: "swap-1",
      provider: "oneinchfusion",
    });
  });

  it("does nothing when no swapId is passed", () => {
    const { store } = renderAutoOpen(undefined, [makeAccount(["swap-1"])]);

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(false);
  });

  it("does nothing when no saved swap matches the swapId", () => {
    const { store } = renderAutoOpen("missing", [makeAccount(["swap-1"])]);

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(false);
  });

  it("does nothing when the receiving account of the saved swap is gone", () => {
    const account = { ...makeAccount([]), swapHistory: [makeEntry("swap-1", "removed")] };
    const { store } = renderAutoOpen("swap-1", [account]);

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(false);
  });

  it("retries on account updates until the swap is saved", () => {
    const { store, rerender } = renderAutoOpen("swap-1", [makeAccount([])]);
    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(false);

    rerender({ swapId: "swap-1", accounts: [makeAccount(["swap-1"])] });

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(true);
    expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
      swapId: "swap-1",
      provider: "oneinchfusion",
    });
  });

  it("re-opens when a different swapId is passed to an already-mounted screen", () => {
    const accounts = [makeAccount(["swap-1", "swap-2"])];
    const { store, rerender } = renderAutoOpen("swap-1", accounts);
    expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
      swapId: "swap-1",
      provider: "oneinchfusion",
    });

    rerender({ swapId: "swap-2", accounts });

    expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
      swapId: "swap-2",
      provider: "oneinchfusion",
    });
  });

  it("does not re-open for the same swapId once it has already been opened", () => {
    const { store, rerender } = renderAutoOpen("swap-1", [makeAccount(["swap-1"])]);
    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(true);

    store.dispatch(closeSwapTransactionStatusDialog());
    rerender({ swapId: "swap-1", accounts: [makeAccount(["swap-1"])] });

    expect(selectIsSwapTransactionStatusDialogOpen(store.getState())).toBe(false);
  });
});

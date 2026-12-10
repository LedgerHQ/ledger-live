import { renderHook } from "@tests/test-renderer";
import type { AccountLike, SwapOperation } from "@ledgerhq/types-live";
import { useAutoOpenSwapDrawer } from "../useAutoOpenSwapDrawer";
import { closeSwapTransactionStatusDrawer } from "~/reducers/swapTransactionStatusDrawer";

const makeEntry = (swapId: string, receiverAccountId = "usdc"): SwapOperation =>
  ({ swapId, provider: "oneinchfusion", receiverAccountId }) as unknown as SwapOperation;

const makeAccounts = (swapIds: string[]): AccountLike[] => [
  {
    type: "TokenAccount",
    id: "usdc",
    swapHistory: swapIds.map(swapId => makeEntry(swapId)),
  } as unknown as AccountLike,
];

describe("useAutoOpenSwapDrawer", () => {
  let swapId: string | undefined;
  let accounts: AccountLike[];

  const render = () => renderHook(() => useAutoOpenSwapDrawer(swapId, accounts));

  beforeEach(() => {
    swapId = undefined;
    accounts = makeAccounts([]);
  });

  it("opens the drawer for the saved swap before its operation is synced", () => {
    swapId = "swap-1";
    accounts = makeAccounts(["swap-0", "swap-1"]);

    const { store } = render();

    expect(store.getState().swapTransactionStatusDrawer).toEqual({
      isOpen: true,
      params: { swapId: "swap-1", provider: "oneinchfusion" },
    });
  });

  it("does nothing when no swapId is passed", () => {
    accounts = makeAccounts(["swap-1"]);

    const { store } = render();

    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(false);
  });

  it("does nothing when no saved swap matches the swapId", () => {
    swapId = "missing";
    accounts = makeAccounts(["swap-1"]);

    const { store } = render();

    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(false);
  });

  it("does nothing when the receiving account of the saved swap is gone", () => {
    swapId = "swap-1";
    accounts = [{ ...makeAccounts([])[0], swapHistory: [makeEntry("swap-1", "removed")] }];

    const { store } = render();

    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(false);
  });

  it("retries on account updates until the swap is saved", () => {
    swapId = "swap-1";

    const { store, rerender } = render();
    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(false);

    accounts = makeAccounts(["swap-1"]);
    rerender({});

    expect(store.getState().swapTransactionStatusDrawer).toEqual({
      isOpen: true,
      params: { swapId: "swap-1", provider: "oneinchfusion" },
    });
  });

  it("re-opens when a different swapId is passed to an already-mounted screen", () => {
    accounts = makeAccounts(["swap-1", "swap-2"]);
    swapId = "swap-1";

    const { store, rerender } = render();
    expect(store.getState().swapTransactionStatusDrawer.params).toEqual({
      swapId: "swap-1",
      provider: "oneinchfusion",
    });

    swapId = "swap-2";
    rerender({});

    expect(store.getState().swapTransactionStatusDrawer.params).toEqual({
      swapId: "swap-2",
      provider: "oneinchfusion",
    });
  });

  it("does not re-open for the same swapId once it has already been opened", () => {
    accounts = makeAccounts(["swap-1"]);
    swapId = "swap-1";

    const { store, rerender } = render();
    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(true);

    store.dispatch(closeSwapTransactionStatusDrawer());
    rerender({});

    expect(store.getState().swapTransactionStatusDrawer.isOpen).toBe(false);
  });
});

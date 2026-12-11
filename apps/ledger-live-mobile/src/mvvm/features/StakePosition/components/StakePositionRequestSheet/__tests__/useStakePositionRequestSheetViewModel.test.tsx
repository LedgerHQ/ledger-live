import React from "react";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  BridgeSyncContext,
  BridgeSyncStateContext,
} from "@ledgerhq/live-common/bridge/react/context";
import type { Account } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  abandonStakePosition,
  useShownStakePosition,
  useStakePositionRequester,
  type ShownStakePosition,
  type ShownStakePositionRequest,
  type StakePositionOrigin,
} from "@features/flow-stake-position";
import { act, renderHook } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { useStakePositionRequestSheetViewModel } from "../useStakePositionRequestSheetViewModel";

// The stake flow of a wallet screen navigates to the Base stack, which no test here mounts.
jest.mock("~/components/Stake/useStakingDrawer", () => ({ useStakingDrawer: () => jest.fn() }));

const mockSync = jest.fn();

const solana = getCryptoCurrencyById("solana");
const STAKE_ACCOUNT = "FakeStake111111111111111111111111111111111";

function hookOptionsOf(account: Account) {
  return {
    overrideInitialState: (state: State): State => ({
      ...state,
      accounts: { ...state.accounts, active: [account] },
    }),
    innerWrapper: ({ children }: { children?: React.ReactNode }) => (
      <BridgeSyncContext.Provider value={mockSync}>
        <BridgeSyncStateContext.Provider value={{}}>{children}</BridgeSyncStateContext.Provider>
      </BridgeSyncContext.Provider>
    ),
  };
}

function renderSheetOf(phase: ShownStakePosition["phase"], syncedSecondsAgo: number) {
  const account = {
    ...genAccount("stake-position-request-sheet", { currency: solana, operationsSize: 0 }),
    lastSyncDate: new Date(Date.now() - syncedSecondsAgo * 1000),
  };
  const request: ShownStakePositionRequest = {
    id: 1,
    origin: "earn",
    accountId: account.id,
    positionId: STAKE_ACCOUNT,
  };
  const view = renderHook(
    () => useStakePositionRequestSheetViewModel({ request, phase }),
    hookOptionsOf(account),
  );
  return { ...view, account };
}

/** The request of a wallet that holds a bitcoin account, which has no position sheet. */
function renderRequestWithoutSheet(origin: StakePositionOrigin) {
  const account = genAccount("stake-position-request-sheet-bitcoin", {
    currency: getCryptoCurrencyById("bitcoin"),
    operationsSize: 0,
  });
  const requester = renderHook(() => useStakePositionRequester(origin));
  const shown = renderHook(() => useShownStakePosition());
  let answer = Promise.resolve<unknown>(undefined);
  act(() => {
    answer = requester.result.current({ accountId: account.id, positionId: STAKE_ACCOUNT });
  });
  const { request } = shown.result.current;
  if (!request) throw new Error("The request is not shown");
  renderHook(() => {
    const { phase } = useShownStakePosition();
    return useStakePositionRequestSheetViewModel({ request, phase });
  }, hookOptionsOf(account));
  return { answer, shown };
}

describe("useStakePositionRequestSheetViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    const { result, unmount } = renderHook(() => useShownStakePosition());
    const id = result.current.request?.id;
    if (id !== undefined) act(() => abandonStakePosition(id));
    unmount();
  });

  describe("a request that is not signed yet", () => {
    it.each(["open", "signing"] as const)(
      "should sync the outdated account once, and wait for it, when the request is %s",
      phase => {
        const { result, account } = renderSheetOf(phase, 120);

        expect(mockSync).toHaveBeenCalledTimes(1);
        expect(mockSync).toHaveBeenCalledWith({
          type: "SYNC_ONE_ACCOUNT",
          accountId: account.id,
          priority: 10,
          reason: "stake-position-open",
        });
        expect(result.current.isSyncing).toBe(true);
      },
    );

    it.each(["open", "signing"] as const)(
      "should not sync an account synced moments ago when the request is %s",
      phase => {
        const { result } = renderSheetOf(phase, 10);

        expect(mockSync).not.toHaveBeenCalled();
        expect(result.current.isSyncing).toBe(false);
      },
    );
  });

  describe("a request that is signed or closed", () => {
    it.each(["committed", "settled", "closed"] as const)(
      "should leave the outdated account alone when the request is %s",
      phase => {
        const { result } = renderSheetOf(phase, 120);

        expect(mockSync).not.toHaveBeenCalled();
        expect(result.current.isSyncing).toBe(false);
      },
    );
  });

  describe("a request for an account whose family has no sheet", () => {
    it.each([
      ["earn", { action: null, reason: "unavailable" }],
      ["account", { action: null }],
    ] as const)(
      "should answer a request of the %s origin as unavailable, and release it so that nothing stays mounted for it",
      async (origin, expectedAnswer) => {
        const { answer, shown } = renderRequestWithoutSheet(origin);

        await expect(answer).resolves.toEqual(expectedAnswer);
        expect(shown.result.current).toEqual({ request: null, phase: "closed" });
      },
    );
  });
});

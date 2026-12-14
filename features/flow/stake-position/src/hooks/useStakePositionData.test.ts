import { useEffect } from "react";
import { act, renderHook } from "@testing-library/react";
import type { z } from "zod";
import {
  useGetEarnPositionsQuery,
  useRefreshEarnPositions,
  type GetEarnPositionsArgs,
} from "@domain/api-earn-positions";
import type { EarnPositionSchema, EarnPositions } from "@domain/entity-earn-position";
import { mockEarnPosition, mockEarnPositions } from "@domain/entity-earn-position/schema.mock";
import { abandonStakePosition } from "../stakePositionRequestStore";
import {
  getStakePositionRequest,
  requestStakePosition,
} from "../stakePositionRequestStore.internals";
import { markStakePositionTransacted } from "../stakePositionTransactions";
import {
  POLL_INTERVAL_MS,
  POLL_TIMEOUT_MS,
  STALE_REREAD_DELAY_MS,
  TRANSACTED_WINDOW_MS,
  clearStakePositionTransaction,
  getStakePositionTransaction,
  positionKeyOf,
} from "../stakePositionTransactions.internals";
import type { StakePositionOrigin } from "../types";
import { useStakePositionData, type UseStakePositionDataInput } from "./useStakePositionData";

jest.mock("@domain/api-earn-positions", () => ({
  useGetEarnPositionsQuery: jest.fn(),
  useRefreshEarnPositions: jest.fn(),
}));

const NETWORK = "solana";
const OWNER_ADDRESS = "Wa11etTestAddress1111111111111111111111111111";
const POSITION_ID = "StakeAccountA1111111111111111111111111111111";
const VALIDATOR = "26pV97Ce83ZQ6Kz9XT4td8tdoUFPTng8Fb8gPyc53dJx";
const OTHER_ADDRESS = "Wa11etTestAddress2222222222222222222222222222";
const POSITION = { ownerAddress: OWNER_ADDRESS, positionId: POSITION_ID };
const OTHER_ADDRESS_POSITION = { ownerAddress: OTHER_ADDRESS, positionId: POSITION_ID };
const NOW = 1_000_000;
const BEFORE_OPEN = NOW - 60_000;

type PositionsQueryState = {
  data?: EarnPositions;
  isError: boolean;
  isFetching?: boolean;
  startedTimeStamp?: number;
  fulfilledTimeStamp?: number;
};

const refetch = jest.fn();
const refreshEarnPositions = jest.fn();
let positionsQuery: PositionsQueryState;
let entries: Map<string, PositionsQueryState>;
let retainedData: EarnPositions | undefined;

const mockPositionsQuery = jest.mocked(useGetEarnPositionsQuery);

let activeSubscriptions = 0;

const skippedQuery = () => ({
  isFetching: false,
  isError: false,
  currentData: undefined,
  data: undefined,
  refetch: () => {
    throw new Error("Cannot refetch a query that has not been started yet.");
  },
});

function useMockedPositionsQuery(args: GetEarnPositionsArgs, options?: { skip?: boolean }) {
  const isSkipped = options?.skip === true;
  useEffect(() => {
    if (isSkipped) return;
    activeSubscriptions += 1;
    return () => {
      activeSubscriptions -= 1;
    };
  }, [isSkipped]);
  return isSkipped ? skippedQuery() : readEntry(args);
}

const entryKeyOf = ({ network, address, fresh }: GetEarnPositionsArgs) =>
  `${network}:${address}:${fresh === true}`;

const PLAIN_ENTRY = entryKeyOf({ network: NETWORK, address: OWNER_ADDRESS, fresh: false });
const FRESH_ENTRY = entryKeyOf({ network: NETWORK, address: OWNER_ADDRESS, fresh: true });
const OTHER_PLAIN_ENTRY = entryKeyOf({ network: NETWORK, address: OTHER_ADDRESS, fresh: false });
const NOTHING_READ_YET: PositionsQueryState = {
  isError: false,
  isFetching: true,
  startedTimeStamp: NOW,
  fulfilledTimeStamp: undefined,
};

function readEntry(args: GetEarnPositionsArgs) {
  const { data: currentData, ...entry } = entries.get(entryKeyOf(args)) ?? positionsQuery;
  const fulfilledTimeStamp = "fulfilledTimeStamp" in entry ? entry.fulfilledTimeStamp : Date.now();
  const data = currentData ?? retainedData;
  retainedData = data;
  return {
    isFetching: false,
    startedTimeStamp: fulfilledTimeStamp,
    ...entry,
    fulfilledTimeStamp,
    currentData,
    data,
    refetch,
  };
}

const positionsWith = (overrides?: Partial<z.input<typeof EarnPositionSchema>>) =>
  mockEarnPositions({
    positions: [mockEarnPosition({ id: POSITION_ID, validatorAddress: VALIDATOR, ...overrides })],
  });

const stale = (overrides?: Partial<z.input<typeof EarnPositionSchema>>) => ({
  ...positionsWith(overrides),
  isStale: true,
});
const lastPositionsQueryCall = () => mockPositionsQuery.mock.lastCall;

const INPUT: UseStakePositionDataInput = {
  request: { id: -1, origin: "account", positionId: POSITION_ID },
  isOpen: true,
  network: NETWORK,
  ownerAddress: OWNER_ADDRESS,
};

function openRequest(origin: StakePositionOrigin) {
  const onResult = jest.fn();
  act(() => {
    void requestStakePosition(
      { accountId: "host-account-id", positionId: POSITION_ID, origin },
      Symbol("player"),
    ).then(onResult);
  });
  const id = getStakePositionRequest()?.shown.id ?? -1;
  return { id, onResult };
}

function renderData(overrides: Partial<UseStakePositionDataInput> = {}) {
  const input: UseStakePositionDataInput = { ...INPUT, ...overrides };
  const hook = renderHook((props: UseStakePositionDataInput) => useStakePositionData(props), {
    initialProps: input,
  });
  const rerenderWith = (state: PositionsQueryState) => {
    positionsQuery = state;
    hook.rerender(input);
  };
  return { ...hook, rerenderWith };
}

const withoutRow = () => mockEarnPositions({ positions: [] });

function renderForEarn() {
  const request = openRequest("earn");
  const hook = renderData({ request: { id: request.id, origin: "earn", positionId: POSITION_ID } });
  return { request, ...hook };
}

const cached = (data: EarnPositions): PositionsQueryState => ({
  data,
  isError: false,
  fulfilledTimeStamp: Date.now() + 1,
});
const staleSnapshotWithoutRow = () => ({ ...withoutRow(), isStale: true });

function renderAfterFirstFollowUp(overrides: Partial<UseStakePositionDataInput> = {}) {
  positionsQuery = { data: stale(), isError: false };
  const view = renderData(overrides);
  act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
  return view;
}

const flushPromises = () => act(() => jest.advanceTimersByTimeAsync(0));

describe("useStakePositionData", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
    positionsQuery = { data: positionsWith(), isError: false };
    entries = new Map();
    retainedData = undefined;
    activeSubscriptions = 0;
    mockPositionsQuery.mockImplementation(
      useMockedPositionsQuery as unknown as typeof useGetEarnPositionsQuery,
    );
    refetch.mockImplementation(() => {
      positionsQuery = {
        fulfilledTimeStamp: NOW,
        ...positionsQuery,
        isFetching: true,
        startedTimeStamp: Date.now(),
      };
    });
    jest.mocked(useRefreshEarnPositions).mockReturnValue(refreshEarnPositions);
  });

  afterEach(() => {
    act(() => clearStakePositionTransaction(POSITION));
    act(() => clearStakePositionTransaction(OTHER_ADDRESS_POSITION));
    const request = getStakePositionRequest();
    if (request) act(() => abandonStakePosition(request.shown.id));
    jest.useRealTimers();
  });

  it("should read the positions of the owner address, again on each open, without polling", () => {
    renderData();

    expect(lastPositionsQueryCall()).toEqual([
      { network: NETWORK, address: OWNER_ADDRESS, fresh: false },
      { skip: false, refetchOnMountOrArgChange: 30, pollingInterval: 0 },
    ]);
  });

  it("should be loading until the positions arrive", () => {
    positionsQuery = { data: undefined, isError: false, isFetching: true };

    const { result } = renderData();

    expect(result.current).toEqual({ kind: "loading" });
  });

  it("should show the position with its own rate", () => {
    const { result } = renderData();

    expect(result.current).toMatchObject({
      kind: "ready",
      status: "active",
      position: { interest: { type: "APY", value: 0.0712 } },
      isStale: false,
      isPolling: false,
    });
  });

  describe("on a wallet screen", () => {
    it("should fail with a retry that reads the positions again", () => {
      positionsQuery = { data: undefined, isError: true, startedTimeStamp: NOW };
      const { result } = renderData();

      expect(result.current).toMatchObject({ kind: "error" });
      if (result.current.kind === "error") result.current.retry();
      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it("should show a position the backend does not report as not found, and keep the request open", async () => {
      const request = openRequest("account");
      positionsQuery = { data: mockEarnPositions({ positions: [] }), isError: false };

      const { result } = renderData({
        request: { id: request.id, origin: "account", positionId: POSITION_ID },
      });
      await flushPromises();

      expect(result.current).toEqual({ kind: "notFound" });
      expect(request.onResult).not.toHaveBeenCalled();
      expect(getStakePositionRequest()?.phase).toBe("open");
    });

    it("should fail, not miss the position, when the read of this open fails on older positions without it", () => {
      positionsQuery = {
        data: mockEarnPositions({ positions: [] }),
        isError: true,
        startedTimeStamp: NOW,
        fulfilledTimeStamp: BEFORE_OPEN,
      };

      const { result } = renderData();

      expect(result.current).toMatchObject({ kind: "error" });
    });
  });

  describe("for the Earn live app", () => {
    it.each([
      ["fails to load", { data: undefined, isError: true, startedTimeStamp: NOW }],
      ["is not reported", { data: mockEarnPositions({ positions: [] }), isError: false }],
      [
        "is missing behind a provider failure",
        {
          data: mockEarnPositions({
            positions: [],
            failures: [{ code: 503, reason: "Provider unavailable" }],
          }),
          isError: false,
        },
      ],
      ["is closed", { data: positionsWith({ status: "archived" }), isError: false }],
    ])(
      "should close the request and answer it unavailable when the position %s",
      async (_case, state) => {
        const request = openRequest("earn");
        positionsQuery = state;

        const { result } = renderData({
          request: { id: request.id, origin: "earn", positionId: POSITION_ID },
        });
        await flushPromises();

        expect(result.current).toEqual({ kind: "unavailable" });
        expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
        expect(getStakePositionRequest()).toBeNull();
      },
    );

    it("should show a position it can read", async () => {
      const request = openRequest("earn");

      const { result } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      await flushPromises();

      expect(result.current).toMatchObject({ kind: "ready" });
      expect(request.onResult).not.toHaveBeenCalled();
    });
  });

  describe("a conclusion waits for a read of this open", () => {
    const CACHED_WITHOUT_ROW: PositionsQueryState = {
      data: mockEarnPositions({ positions: [] }),
      isError: false,
      fulfilledTimeStamp: BEFORE_OPEN,
      startedTimeStamp: BEFORE_OPEN,
    };

    it("should keep loading, without answering Earn, while the read of this open runs", async () => {
      const request = openRequest("earn");
      positionsQuery = { ...CACHED_WITHOUT_ROW, isFetching: true, startedTimeStamp: NOW };

      const { result, rerenderWith } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      await flushPromises();

      expect(result.current).toEqual({ kind: "loading" });
      expect(request.onResult).not.toHaveBeenCalled();

      rerenderWith({ data: positionsWith(), isError: false, fulfilledTimeStamp: NOW + 1 });

      expect(result.current).toMatchObject({ kind: "ready" });
      expect(request.onResult).not.toHaveBeenCalled();
    });

    it("should read again, then conclude, when positions cached before this open lack the position", async () => {
      const request = openRequest("earn");
      positionsQuery = CACHED_WITHOUT_ROW;

      const { result, rerenderWith } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      await flushPromises();

      expect(refetch).toHaveBeenCalledTimes(1);
      expect(result.current).toEqual({ kind: "loading" });
      expect(request.onResult).not.toHaveBeenCalled();

      rerenderWith({ ...CACHED_WITHOUT_ROW, isFetching: true, startedTimeStamp: NOW });
      rerenderWith({ ...CACHED_WITHOUT_ROW, fulfilledTimeStamp: NOW, startedTimeStamp: NOW });
      await flushPromises();

      expect(refetch).toHaveBeenCalledTimes(1);
      expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
    });

    it("should show cached positions that hold the position at once, without reading again", () => {
      positionsQuery = { ...CACHED_WITHOUT_ROW, data: positionsWith() };

      const { result } = renderData();

      expect(result.current).toMatchObject({ kind: "ready" });
      expect(refetch).not.toHaveBeenCalled();
    });

    it("should hold no subscription to the positions while the surface is closed", () => {
      renderData({ isOpen: false });

      expect(activeSubscriptions).toBe(0);
    });

    it("should drop its subscription once the surface closes, and keep showing the position", () => {
      const { result, rerender } = renderData();
      expect(activeSubscriptions).toBe(1);

      rerender({ ...INPUT, isOpen: false });

      expect(activeSubscriptions).toBe(0);
      expect(result.current).toMatchObject({ kind: "ready" });
    });

    it("should keep the answer that closed the Earn request while the surface animates out", () => {
      positionsQuery = { data: withoutRow(), isError: false };
      const request = openRequest("earn");
      const { result, rerender } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      expect(result.current).toEqual({ kind: "unavailable" });

      rerender({
        ...INPUT,
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
        isOpen: false,
      });

      expect(result.current).toEqual({ kind: "unavailable" });
    });

    it("should read again when the surface opens again", () => {
      const { rerender } = renderData({ isOpen: false });

      rerender({ ...INPUT, isOpen: true });

      expect(activeSubscriptions).toBe(1);
    });

    it("should not read again while the surface is closed", () => {
      positionsQuery = CACHED_WITHOUT_ROW;

      renderData({ isOpen: false });

      expect(refetch).not.toHaveBeenCalled();
    });
  });

  describe("a stale snapshot", () => {
    it("should be read once more a few seconds later, and no more", () => {
      positionsQuery = { data: stale(), isError: false };
      const { result, rerenderWith } = renderData();

      expect(result.current).toMatchObject({ kind: "ready", isStale: true });
      act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS - 1));
      expect(refetch).not.toHaveBeenCalled();
      act(() => jest.advanceTimersByTime(1));
      expect(refetch).toHaveBeenCalledTimes(1);

      rerenderWith({ data: stale(), isError: false, fulfilledTimeStamp: Date.now() + 1 });
      act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it("should stop saying the position is updating once the read again is fresh", () => {
      positionsQuery = { data: stale(), isError: false };
      const { result, rerenderWith } = renderData();
      act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));

      rerenderWith({ data: positionsWith(), isError: false, fulfilledTimeStamp: Date.now() + 1 });

      expect(result.current).toMatchObject({ kind: "ready", isStale: false });
    });

    describe("cached shortly before this open, which the open does not read again", () => {
      const CACHED_SHORTLY_BEFORE_OPEN = NOW - 10_000;

      it("should be read once more a few seconds after the open, then stop saying it is updating", () => {
        positionsQuery = {
          data: stale(),
          isError: false,
          fulfilledTimeStamp: CACHED_SHORTLY_BEFORE_OPEN,
        };
        const { result, rerenderWith } = renderData();

        expect(result.current).toMatchObject({ kind: "ready", isStale: true });
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS - 1));
        expect(refetch).not.toHaveBeenCalled();
        act(() => jest.advanceTimersByTime(1));
        expect(refetch).toHaveBeenCalledTimes(1);

        rerenderWith({ data: positionsWith(), isError: false, fulfilledTimeStamp: Date.now() + 1 });

        expect(result.current).toMatchObject({ kind: "ready", isStale: false });
      });

      it("should be read once more only, even when that read is stale again", () => {
        positionsQuery = {
          data: stale(),
          isError: false,
          fulfilledTimeStamp: CACHED_SHORTLY_BEFORE_OPEN,
        };
        const { rerenderWith } = renderData();
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
        expect(refetch).toHaveBeenCalledTimes(1);

        rerenderWith({ data: stale(), isError: false, fulfilledTimeStamp: Date.now() + 1 });
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

        expect(refetch).toHaveBeenCalledTimes(1);
      });

      it("should not be read once more while the surface is closed", () => {
        positionsQuery = {
          data: stale(),
          isError: false,
          fulfilledTimeStamp: CACHED_SHORTLY_BEFORE_OPEN,
        };
        renderData({ isOpen: false });

        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

        expect(refetch).not.toHaveBeenCalled();
      });
    });

    describe("older than the open reads again, which then starts its own read", () => {
      const CACHED_LONG_BEFORE_OPEN: PositionsQueryState = {
        data: stale(),
        isError: false,
        fulfilledTimeStamp: BEFORE_OPEN,
      };

      it("should not be read once more on top of the read that the open starts", () => {
        positionsQuery = CACHED_LONG_BEFORE_OPEN;
        const { rerenderWith } = renderData();

        rerenderWith({ ...CACHED_LONG_BEFORE_OPEN, isFetching: true, startedTimeStamp: NOW });
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

        expect(refetch).not.toHaveBeenCalled();
      });

      it("should not be read once more on top of the read that already runs", () => {
        positionsQuery = { ...CACHED_LONG_BEFORE_OPEN, isFetching: true, startedTimeStamp: NOW };
        renderData();

        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

        expect(refetch).not.toHaveBeenCalled();
      });
    });

    describe("for each set of arguments of the read, once its first follow up was used", () => {
      it.each<[string, Partial<UseStakePositionDataInput>]>([
        ["address", { ownerAddress: OTHER_ADDRESS }],
        ["network", { network: "ethereum" }],
      ])(
        "should read a stale snapshot of another %s once more, as it did the first",
        (_name, change) => {
          const { result, rerender } = renderAfterFirstFollowUp();
          entries.set(
            entryKeyOf({
              network: change.network ?? NETWORK,
              address: change.ownerAddress ?? OWNER_ADDRESS,
              fresh: false,
            }),
            cached(stale()),
          );

          rerender({ ...INPUT, ...change });

          expect(result.current).toMatchObject({ kind: "ready", isStale: true });
          act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS - 1));
          expect(refetch).toHaveBeenCalledTimes(1);
          act(() => jest.advanceTimersByTime(1));
          expect(refetch).toHaveBeenCalledTimes(2);
        },
      );

      it("should read the stale snapshot that the reads after a recorded transaction show once more", () => {
        const { result } = renderAfterFirstFollowUp();
        entries.set(FRESH_ENTRY, {
          ...cached(stale({ status: "deactivating" })),
          startedTimeStamp: Date.now() + 1,
        });

        act(() => markStakePositionTransacted({ ...POSITION, action: "deactivate" }));

        expect(result.current).toMatchObject({
          kind: "ready",
          status: "deactivating",
          isStale: true,
          isPolling: false,
        });
        expect(refreshEarnPositions).toHaveBeenCalledWith(OWNER_ADDRESS);
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
        expect(refetch).toHaveBeenCalledTimes(2);
      });

      it("should wait the whole delay for the stale snapshot of other arguments, not the rest of the earlier one", () => {
        positionsQuery = { data: stale(), isError: false };
        const { rerender } = renderData();
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS - 2_000));
        entries.set(OTHER_PLAIN_ENTRY, cached(stale()));

        rerender({ ...INPUT, ownerAddress: OTHER_ADDRESS });
        act(() => jest.advanceTimersByTime(2_000));

        expect(refetch).not.toHaveBeenCalled();
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS - 2_000));
        expect(refetch).toHaveBeenCalledTimes(1);
      });

      it("should not read a query once more again when its arguments come back", () => {
        const { rerender } = renderAfterFirstFollowUp();
        entries.set(OTHER_PLAIN_ENTRY, cached(stale()));
        rerender({ ...INPUT, ownerAddress: OTHER_ADDRESS });
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
        expect(refetch).toHaveBeenCalledTimes(2);

        entries.set(PLAIN_ENTRY, cached(stale()));
        rerender(INPUT);
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS * 2));

        expect(refetch).toHaveBeenCalledTimes(2);
      });

      it("should keep the request of the Earn live app open for the first stale snapshot of other arguments that lacks the position", async () => {
        const request = openRequest("earn");
        const earn = {
          request: { id: request.id, origin: "earn" as const, positionId: POSITION_ID },
        };
        const { result, rerender } = renderAfterFirstFollowUp(earn);
        entries.set(OTHER_PLAIN_ENTRY, cached(staleSnapshotWithoutRow()));

        rerender({ ...INPUT, ...earn, ownerAddress: OTHER_ADDRESS });
        await flushPromises();

        expect(result.current).toEqual({ kind: "loading" });
        expect(request.onResult).not.toHaveBeenCalled();
        act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
        expect(refetch).toHaveBeenCalledTimes(2);
        entries.set(OTHER_PLAIN_ENTRY, cached(positionsWith()));
        rerender({ ...INPUT, ...earn, ownerAddress: OTHER_ADDRESS });
        await flushPromises();
        expect(result.current).toMatchObject({ kind: "ready" });
        expect(request.onResult).not.toHaveBeenCalled();
      });

      it("should keep the request of the Earn live app open when the surface opens again after a completed follow up", async () => {
        const request = openRequest("earn");
        const earn = {
          request: { id: request.id, origin: "earn" as const, positionId: POSITION_ID },
        };
        const { result, rerender } = renderAfterFirstFollowUp(earn);
        rerender({ ...INPUT, ...earn, isOpen: false });
        act(() => jest.advanceTimersByTime(1_000));
        entries.set(PLAIN_ENTRY, cached(staleSnapshotWithoutRow()));
        act(() => jest.advanceTimersByTime(1_000));

        rerender({ ...INPUT, ...earn, isOpen: true });
        await flushPromises();

        expect(result.current).toEqual({ kind: "loading" });
        expect(request.onResult).not.toHaveBeenCalled();
      });
    });

    it("should keep loading a stale snapshot without the position until its second read", async () => {
      const request = openRequest("earn");
      const staleWithoutRow = { ...mockEarnPositions({ positions: [] }), isStale: true };
      positionsQuery = { data: staleWithoutRow, isError: false, fulfilledTimeStamp: NOW };
      const { result, rerenderWith } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      await flushPromises();

      expect(result.current).toEqual({ kind: "loading" });
      act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));
      expect(refetch).toHaveBeenCalledTimes(1);
      expect(result.current).toEqual({ kind: "loading" });
      expect(request.onResult).not.toHaveBeenCalled();

      rerenderWith({ data: positionsWith(), isError: false, fulfilledTimeStamp: Date.now() });
      await flushPromises();

      expect(result.current).toMatchObject({ kind: "ready" });
      expect(request.onResult).not.toHaveBeenCalled();
    });

    it("should conclude once its second read still lacks the position", async () => {
      const request = openRequest("earn");
      const staleWithoutRow = { ...mockEarnPositions({ positions: [] }), isStale: true };
      positionsQuery = { data: staleWithoutRow, isError: false, fulfilledTimeStamp: NOW };
      const { rerenderWith } = renderData({
        request: { id: request.id, origin: "earn", positionId: POSITION_ID },
      });
      act(() => jest.advanceTimersByTime(STALE_REREAD_DELAY_MS));

      rerenderWith({ data: staleWithoutRow, isError: false, fulfilledTimeStamp: Date.now() });
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
    });
  });

  describe("after the user's own transaction", () => {
    it("should read fresh positions and poll them while the backend shows the position as before", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });

      const { result } = renderData();

      expect(lastPositionsQueryCall()).toEqual([
        { network: NETWORK, address: OWNER_ADDRESS, fresh: true },
        { skip: false, refetchOnMountOrArgChange: 30, pollingInterval: POLL_INTERVAL_MS },
      ]);
      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
    });

    it("should read fresh and poll once the transaction is recorded while the surface shows the position", () => {
      const { result } = renderData();
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: false });

      act(() => markStakePositionTransacted({ ...POSITION, action: "deactivate" }));

      expect(lastPositionsQueryCall()).toEqual([
        { network: NETWORK, address: OWNER_ADDRESS, fresh: true },
        { skip: false, refetchOnMountOrArgChange: 30, pollingInterval: POLL_INTERVAL_MS },
      ]);
      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
    });

    it("should stop polling, forget the transaction and drop the cached positions once the backend shows it", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      const { result, rerenderWith } = renderData();

      rerenderWith({ data: positionsWith({ status: "deactivating" }), isError: false });

      expect(result.current).toMatchObject({
        kind: "ready",
        status: "deactivating",
        isPolling: false,
      });
      expect(refreshEarnPositions).toHaveBeenCalledWith(OWNER_ADDRESS);
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: 0 });
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: true });
    });

    it("should keep polling a withdrawal while the backend snapshot that lacks the row is stale", () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      const { rerenderWith } = renderData();

      rerenderWith({
        data: { ...mockEarnPositions({ positions: [] }), isStale: true },
        isError: false,
      });

      expect(refreshEarnPositions).not.toHaveBeenCalled();
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: true });
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
    });

    it("should not wait on the next open once the backend has shown it", () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      positionsQuery = { data: mockEarnPositions({ positions: [] }), isError: false };
      renderData().unmount();

      renderData();

      expect(lastPositionsQueryCall()).toEqual([
        { network: NETWORK, address: OWNER_ADDRESS, fresh: false },
        { skip: false, refetchOnMountOrArgChange: 30, pollingInterval: 0 },
      ]);
    });

    it("should stop polling after a minute, and wait again on the next open", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      const { result, unmount } = renderData();

      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS));

      expect(result.current).toMatchObject({ kind: "ready", isPolling: false });
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: 0 });
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: true });

      unmount();
      renderData();
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
    });

    it("should wait a full minute again when the surface opens again without unmounting", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      const { result, rerender } = renderData();
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS));
      expect(result.current).toMatchObject({ isPolling: false });

      rerender({ ...INPUT, isOpen: false });
      rerender({ ...INPUT, isOpen: true });

      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS - 1));
      expect(result.current).toMatchObject({ isPolling: true });
      act(() => jest.advanceTimersByTime(1));
      expect(result.current).toMatchObject({ isPolling: false });
    });

    it("should not spend the polling window of the next open while the surface is closed", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      const { result, rerender } = renderData();
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS / 2));

      rerender({ ...INPUT, isOpen: false });
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS));
      rerender({ ...INPUT, isOpen: true });

      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS - 1));
      expect(result.current).toMatchObject({ isPolling: true });
    });

    it("should wait a minute again for a second transaction recorded in the same open", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      const { result } = renderData();
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS));
      expect(result.current).toMatchObject({ isPolling: false });

      act(() => markStakePositionTransacted({ ...POSITION, action: "deactivate" }));

      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
      act(() => jest.advanceTimersByTime(POLL_TIMEOUT_MS));
      expect(result.current).toMatchObject({ isPolling: false });
    });

    it("should not poll while the surface is closed", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });

      renderData({ isOpen: false });

      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: 0 });
    });

    it("should not wait for a transaction older than the window", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      jest.setSystemTime(NOW + TRANSACTED_WINDOW_MS + 1);

      const { result } = renderData();

      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: false });
      expect(result.current).toMatchObject({ kind: "ready", isPolling: false });
    });

    it("should not wait for a transaction on another position of the address", () => {
      markStakePositionTransacted({
        ...POSITION,
        positionId: "OtherStakeAccount",
        action: "withdraw",
      });

      renderData();

      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: false });
      act(() => clearStakePositionTransaction({ ...POSITION, positionId: "OtherStakeAccount" }));
    });

    it("should keep polling a withdrawal while the row reports a zero balance, which may still hold SOL", () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      positionsQuery = {
        data: positionsWith({ status: "deactivated", balance: "0" }),
        isError: false,
      };

      const { result } = renderData();

      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
      expect(refreshEarnPositions).not.toHaveBeenCalled();
    });
  });

  describe("when the arguments of the read change", () => {
    it.each<[string, Partial<UseStakePositionDataInput>]>([
      ["address", { ownerAddress: OTHER_ADDRESS }],
      ["network", { network: "ethereum" }],
    ])(
      "should not show the position read for the previous %s while the new read runs",
      (_name, change) => {
        const { result, rerender } = renderData();
        const switched = entryKeyOf({
          network: change.network ?? NETWORK,
          address: change.ownerAddress ?? OWNER_ADDRESS,
          fresh: false,
        });
        entries.set(switched, NOTHING_READ_YET);

        rerender({ ...INPUT, ...change });

        expect(result.current).toEqual({ kind: "loading" });

        entries.set(switched, {
          data: positionsWith({ balance: "5" }),
          isError: false,
          startedTimeStamp: NOW,
          fulfilledTimeStamp: NOW + 1,
        });
        rerender({ ...INPUT, ...change });

        expect(result.current).toMatchObject({ kind: "ready", position: { balance: "5" } });
      },
    );

    it("should fail, not show the previous position, when the read for the new address fails", () => {
      const { result, rerender } = renderData();
      entries.set(entryKeyOf({ network: NETWORK, address: OTHER_ADDRESS, fresh: false }), {
        isError: true,
        startedTimeStamp: NOW,
        fulfilledTimeStamp: undefined,
      });

      rerender({ ...INPUT, ownerAddress: OTHER_ADDRESS });

      expect(result.current).toMatchObject({ kind: "error" });
    });

    it("should not take the rows read for the previous address as the proof of a transaction on the new one", () => {
      markStakePositionTransacted({ ...OTHER_ADDRESS_POSITION, action: "withdraw" });
      positionsQuery = { data: mockEarnPositions({ positions: [] }), isError: false };
      const { result, rerender } = renderData();
      entries.set(
        entryKeyOf({ network: NETWORK, address: OTHER_ADDRESS, fresh: true }),
        NOTHING_READ_YET,
      );

      rerender({ ...INPUT, ownerAddress: OTHER_ADDRESS });

      expect(result.current).toEqual({ kind: "loading" });
      expect(refreshEarnPositions).not.toHaveBeenCalled();
      expect(getStakePositionTransaction(positionKeyOf(OTHER_ADDRESS_POSITION))).toBeDefined();
    });
  });

  describe("fresh reads", () => {
    it("should wait for fresh reads, then keep them, when the transaction is recorded while the position shows", () => {
      entries.set(FRESH_ENTRY, NOTHING_READ_YET);
      const { result, rerender } = renderData();
      expect(result.current).toMatchObject({ kind: "ready", status: "active" });

      act(() => markStakePositionTransacted({ ...POSITION, action: "deactivate" }));
      expect(result.current).toEqual({ kind: "loading" });

      entries.set(FRESH_ENTRY, {
        data: positionsWith(),
        isError: false,
        startedTimeStamp: NOW,
        fulfilledTimeStamp: NOW + 1,
      });
      rerender(INPUT);
      expect(result.current).toMatchObject({ kind: "ready", status: "active", isPolling: true });

      entries.set(FRESH_ENTRY, {
        data: positionsWith({ status: "deactivating" }),
        isError: false,
        startedTimeStamp: NOW + POLL_INTERVAL_MS,
        fulfilledTimeStamp: NOW + POLL_INTERVAL_MS + 1,
      });
      rerender(INPUT);

      expect(result.current).toMatchObject({
        kind: "ready",
        status: "deactivating",
        isPolling: false,
      });
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: true });
    });

    it("should keep the rows that showed the transaction, and keep reading fresh, once it is shown", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      entries.set(PLAIN_ENTRY, {
        data: positionsWith(),
        isError: false,
        startedTimeStamp: BEFORE_OPEN,
        fulfilledTimeStamp: BEFORE_OPEN,
      });
      entries.set(FRESH_ENTRY, {
        data: positionsWith({ status: "deactivating" }),
        isError: false,
        startedTimeStamp: NOW,
        fulfilledTimeStamp: NOW + 1,
      });

      const { result } = renderData();

      expect(getStakePositionTransaction(positionKeyOf(POSITION))).toBeUndefined();
      expect(result.current).toMatchObject({
        kind: "ready",
        status: "deactivating",
        isPolling: false,
      });
      expect(lastPositionsQueryCall()?.[0]).toMatchObject({ fresh: true });
    });
  });

  describe("a result that predates the transaction", () => {
    type Read = Pick<PositionsQueryState, "isFetching" | "startedTimeStamp" | "fulfilledTimeStamp">;
    const PREDATING_READS: [string, Read][] = [
      ["was cached before it", { startedTimeStamp: NOW - 5_000, fulfilledTimeStamp: NOW - 4_000 }],
      [
        "comes from a read that started before it",
        { startedTimeStamp: NOW - 1_000, fulfilledTimeStamp: NOW + 1_000 },
      ],
      [
        "is kept while a newer read runs",
        { isFetching: true, startedTimeStamp: NOW + 1_000, fulfilledTimeStamp: NOW - 4_000 },
      ],
    ];

    it("should keep waiting when the rows predate the transaction and the newer read failed", () => {
      markStakePositionTransacted({ ...POSITION, action: "deactivate" });
      positionsQuery = {
        data: positionsWith({ status: "deactivating" }),
        isError: true,
        startedTimeStamp: NOW + 1_000,
        fulfilledTimeStamp: NOW - 4_000,
      };

      const { result } = renderData();

      expect(result.current).toMatchObject({ kind: "ready", isPolling: true });
      expect(refreshEarnPositions).not.toHaveBeenCalled();
      expect(getStakePositionTransaction(positionKeyOf(POSITION))).toBeDefined();
    });

    describe.each([
      [
        "a deactivation",
        "deactivate",
        () => positionsWith({ status: "deactivating" }),
        { kind: "ready", status: "deactivating", isPolling: true },
        { kind: "ready", status: "deactivating", isPolling: false },
      ],
      [
        "a withdrawal",
        "withdraw",
        () => mockEarnPositions({ positions: [] }),
        { kind: "loading" },
        { kind: "notFound" },
      ],
    ] as const)("after %s", (_name, action, rowsThatShowIt, whileWaiting, onceShown) => {
      it.each(PREDATING_READS)("should keep waiting when the result %s", (_case, read) => {
        markStakePositionTransacted({ ...POSITION, action });
        positionsQuery = { data: rowsThatShowIt(), isError: false, ...read };

        const { result } = renderData();

        expect(result.current).toMatchObject(whileWaiting);
        expect(refreshEarnPositions).not.toHaveBeenCalled();
        expect(getStakePositionTransaction(positionKeyOf(POSITION))).toBeDefined();
        expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
      });

      it("should take the transaction as shown by the first read that started at or after it", () => {
        markStakePositionTransacted({ ...POSITION, action });
        positionsQuery = {
          data: rowsThatShowIt(),
          isError: false,
          startedTimeStamp: NOW - 1,
          fulfilledTimeStamp: NOW + 1,
        };
        const { result, rerenderWith } = renderData();
        expect(result.current).toMatchObject(whileWaiting);
        expect(refreshEarnPositions).not.toHaveBeenCalled();

        rerenderWith({
          data: rowsThatShowIt(),
          isError: false,
          startedTimeStamp: NOW,
          fulfilledTimeStamp: NOW + 1,
        });

        expect(result.current).toMatchObject(onceShown);
        expect(refreshEarnPositions).toHaveBeenCalledWith(OWNER_ADDRESS);
        expect(getStakePositionTransaction(positionKeyOf(POSITION))).toBeUndefined();
      });
    });
  });

  describe("for the Earn live app, after a withdrawal", () => {
    it("should keep the request open while the snapshot that lacks the position is stale", async () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      positionsQuery = { data: { ...withoutRow(), isStale: true }, isError: false };

      const { request, result } = renderForEarn();
      await flushPromises();

      expect(result.current).toEqual({ kind: "loading" });
      expect(request.onResult).not.toHaveBeenCalled();
      expect(getStakePositionRequest()?.phase).toBe("open");
      expect(lastPositionsQueryCall()?.[1]).toMatchObject({ pollingInterval: POLL_INTERVAL_MS });
    });

    it("should close the request once the backend shows the withdrawal", async () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      positionsQuery = { data: { ...withoutRow(), isStale: true }, isError: false };
      const { request, rerenderWith } = renderForEarn();
      await flushPromises();
      expect(request.onResult).not.toHaveBeenCalled();

      rerenderWith({
        data: withoutRow(),
        isError: false,
        fulfilledTimeStamp: NOW + POLL_INTERVAL_MS,
      });
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
      expect(getStakePositionRequest()).toBeNull();
    });

    it("should close the request once the minute is over without the withdrawal being shown", async () => {
      markStakePositionTransacted({ ...POSITION, action: "withdraw" });
      positionsQuery = {
        data: withoutRow(),
        isError: false,
        startedTimeStamp: NOW - 1_000,
        fulfilledTimeStamp: NOW + 1_000,
      };
      const { request } = renderForEarn();
      await flushPromises();
      expect(request.onResult).not.toHaveBeenCalled();

      await act(() => jest.advanceTimersByTimeAsync(POLL_TIMEOUT_MS));

      expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
    });
  });
});

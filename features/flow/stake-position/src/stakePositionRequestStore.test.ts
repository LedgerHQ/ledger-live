import { act, renderHook } from "@testing-library/react";
import {
  abandonStakePosition,
  answerStakePositionUnavailable,
  commitStakePosition,
  consumeStakePositionIntent,
  dismissStakePosition,
  releaseStakePosition,
  reopenStakePosition,
  settleStakePosition,
  startSigningStakePosition,
  useIsStakePositionShown,
  useShownStakePosition,
  useStakePositionOpener,
  useStakePositionRequester,
} from "./stakePositionRequestStore";
import {
  getStakePositionRequest,
  requestStakePosition,
} from "./stakePositionRequestStore.internals";
import type { StakePositionOrigin, StakePositionRequestInput } from "./types";

const INPUT: StakePositionRequestInput = {
  accountId: "host-account-id",
  positionId: "stake-account-address",
};

const flushPromises = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

const phaseOf = () => getStakePositionRequest()?.phase ?? "removed";

function open(origin: StakePositionOrigin = "earn", owner = Symbol("requester")) {
  const onResult = jest.fn();
  const onError = jest.fn();
  let promise: Promise<unknown> = Promise.resolve();
  act(() => {
    promise = requestStakePosition({ ...INPUT, origin }, owner).then(onResult, onError);
  });
  const id = getStakePositionRequest()?.shown.id ?? -1;
  return { id, promise, onResult, onError };
}

function openUntil(signal: AbortSignal) {
  const { result } = renderHook(() => useStakePositionRequester("earn"));
  let answer: Promise<unknown> = Promise.resolve();
  act(() => {
    answer = result.current(INPUT, { signal });
  });
  return { answer, id: getStakePositionRequest()?.shown.id ?? -1 };
}

describe("stakePositionRequestStore", () => {
  afterEach(() => {
    const request = getStakePositionRequest();
    if (request) act(() => abandonStakePosition(request.shown.id));
  });

  it("should keep a new request open until the user answers", async () => {
    const { result } = renderHook(() => useShownStakePosition());

    const request = open();
    await flushPromises();

    expect(result.current).toEqual({
      request: { ...INPUT, origin: "earn", id: request.id },
      phase: "open",
    });
    expect(request.onResult).not.toHaveBeenCalled();
  });

  it("should drop the intent of the request once it is consumed, and keep it through a reopen", () => {
    const owner = Symbol("requester");
    act(() => {
      void requestStakePosition({ ...INPUT, origin: "earn", intent: "withdraw" }, owner);
    });
    const id = getStakePositionRequest()?.shown.id ?? -1;
    expect(getStakePositionRequest()?.shown.intent).toBe("withdraw");

    act(() => consumeStakePositionIntent(id));
    act(() => startSigningStakePosition(id));
    act(() => reopenStakePosition(id));

    expect(getStakePositionRequest()?.shown.intent).toBeUndefined();
    expect(phaseOf()).toBe("open");
  });

  it("should answer null and remove the request when the user dismisses it", async () => {
    const request = open();

    act(() => dismissStakePosition(request.id));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledWith({ action: null });
    expect(phaseOf()).toBe("removed");
  });

  it("should answer null to an open request that a new one replaces", async () => {
    const first = open();

    const second = open();
    await flushPromises();

    expect(first.onResult).toHaveBeenCalledWith({ action: null });
    expect(getStakePositionRequest()?.shown.id).toBe(second.id);
    expect(phaseOf()).toBe("open");
  });

  it("should show one position at a time: a request from another origin replaces an open one", async () => {
    const fromEarn = open("earn");

    const fromAccount = open("account");
    await flushPromises();

    expect(fromEarn.onResult).toHaveBeenCalledWith({ action: null });
    expect(getStakePositionRequest()?.shown).toMatchObject({
      id: fromAccount.id,
      origin: "account",
    });
  });

  it("should refuse a new request while one is committed, without touching it", async () => {
    const committed = open();
    act(() => {
      commitStakePosition(committed.id);
    });

    const refused = open();
    await flushPromises();

    expect(refused.onError).toHaveBeenCalledWith(
      expect.objectContaining({ name: "StakePositionBusy" }),
    );
    expect(getStakePositionRequest()?.shown.id).toBe(committed.id);
    expect(phaseOf()).toBe("committed");
    expect(committed.onResult).not.toHaveBeenCalled();
  });

  it("should replace a settled request without answering it again", async () => {
    const settled = open();
    act(() => settleStakePosition(settled.id, "earnMore"));

    const next = open();
    await flushPromises();

    expect(settled.onResult).toHaveBeenCalledTimes(1);
    expect(getStakePositionRequest()?.shown.id).toBe(next.id);
    expect(phaseOf()).toBe("open");
  });

  it("should say the request is committed, once", () => {
    const request = open();

    expect(commitStakePosition(request.id)).toBe(true);
    expect(commitStakePosition(request.id)).toBe(false);
  });

  it("should not commit a request the user dismissed, so its late signature is not broadcast", async () => {
    const request = open();
    act(() => dismissStakePosition(request.id));
    await flushPromises();

    expect(commitStakePosition(request.id)).toBe(false);
    expect(phaseOf()).not.toBe("committed");
  });

  it("should keep a committed request pending when the user tries to dismiss it", async () => {
    const request = open();
    act(() => {
      commitStakePosition(request.id);
    });

    act(() => dismissStakePosition(request.id));
    await flushPromises();

    expect(request.onResult).not.toHaveBeenCalled();
    expect(phaseOf()).toBe("committed");
  });

  it("should answer the action once broadcast, and keep the result shown until it is closed", async () => {
    const request = open();
    act(() => {
      commitStakePosition(request.id);
    });

    act(() => settleStakePosition(request.id, "deactivate"));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledWith({ action: "deactivate" });
    expect(phaseOf()).toBe("settled");

    act(() => dismissStakePosition(request.id));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledTimes(1);
    expect(phaseOf()).toBe("removed");
  });

  it("should answer earnMore from an open request", async () => {
    const request = open();

    act(() => settleStakePosition(request.id, "earnMore"));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledWith({ action: "earnMore" });
  });

  it("should answer once when the request is settled twice", async () => {
    const request = open();

    act(() => settleStakePosition(request.id, "withdraw"));
    act(() => settleStakePosition(request.id, "earnMore"));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledTimes(1);
    expect(request.onResult).toHaveBeenCalledWith({ action: "withdraw" });
  });

  it("should answer null and remove a committed request the flow abandons", async () => {
    const request = open();
    act(() => {
      commitStakePosition(request.id);
    });

    act(() => abandonStakePosition(request.id));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledWith({ action: null });
    expect(phaseOf()).toBe("removed");
  });

  it("should remove a settled request the flow abandons without answering it again", async () => {
    const request = open();
    act(() => settleStakePosition(request.id, "deactivate"));

    act(() => abandonStakePosition(request.id));
    await flushPromises();

    expect(request.onResult).toHaveBeenCalledTimes(1);
    expect(phaseOf()).toBe("removed");
  });

  describe("when the host cannot show the position", () => {
    it("should close the Earn live app's request and answer it unavailable", async () => {
      const request = open("earn");

      act(() => answerStakePositionUnavailable(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null, reason: "unavailable" });
      expect(phaseOf()).toBe("removed");
    });

    it("should close a wallet screen's request without a reason", async () => {
      const request = open("account");

      act(() => answerStakePositionUnavailable(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null });
      expect(phaseOf()).toBe("removed");
    });

    it("should answer once when it is reported twice", async () => {
      const request = open("earn");

      act(() => answerStakePositionUnavailable(request.id));
      act(() => answerStakePositionUnavailable(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["committed", (id: number) => commitStakePosition(id)],
      ["settled", (id: number) => settleStakePosition(id, "deactivate")],
    ])("should leave a %s request going", async (phase, moveTo) => {
      const request = open("earn");
      act(() => moveTo(request.id));
      await flushPromises();
      const answersBefore = request.onResult.mock.calls.length;

      act(() => answerStakePositionUnavailable(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledTimes(answersBefore);
      expect(phaseOf()).toBe(phase);
    });
  });

  describe("when a signed transaction fails and the user can retry", () => {
    it("should reopen the committed request so the user can dismiss it", async () => {
      const request = open();
      act(() => {
        commitStakePosition(request.id);
      });

      act(() => reopenStakePosition(request.id));
      expect(phaseOf()).toBe("open");

      act(() => dismissStakePosition(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null });
      expect(phaseOf()).toBe("removed");
    });

    it("should let the user commit the retry again", () => {
      const request = open();
      act(() => {
        commitStakePosition(request.id);
      });
      act(() => reopenStakePosition(request.id));

      act(() => {
        commitStakePosition(request.id);
      });

      expect(phaseOf()).toBe("committed");
    });

    it("should not reopen a request that is not committed", () => {
      const request = open();
      act(() => settleStakePosition(request.id, "deactivate"));

      act(() => reopenStakePosition(request.id));

      expect(phaseOf()).toBe("settled");
    });
  });

  describe("while the device shows the exit", () => {
    it("should refuse a new request, without touching the one being signed", async () => {
      const signing = open();
      act(() => startSigningStakePosition(signing.id));

      const refused = open();
      await flushPromises();

      expect(refused.onError).toHaveBeenCalledWith(
        expect.objectContaining({ name: "StakePositionBusy" }),
      );
      expect(getStakePositionRequest()?.shown.id).toBe(signing.id);
      expect(phaseOf()).toBe("signing");
      expect(signing.onResult).not.toHaveBeenCalled();
    });

    it("should answer null and remove the request when the user dismisses it", async () => {
      const request = open();
      act(() => startSigningStakePosition(request.id));

      act(() => dismissStakePosition(request.id));
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null });
      expect(phaseOf()).toBe("removed");
    });

    it("should commit the request once the transaction is signed", () => {
      const request = open();
      act(() => startSigningStakePosition(request.id));

      act(() => {
        commitStakePosition(request.id);
      });

      expect(phaseOf()).toBe("committed");
    });

    it("should reopen the request when the device step ends without a signature", async () => {
      const request = open();
      act(() => startSigningStakePosition(request.id));

      act(() => reopenStakePosition(request.id));
      expect(phaseOf()).toBe("open");

      const next = open();
      await flushPromises();

      expect(request.onResult).toHaveBeenCalledWith({ action: null });
      expect(getStakePositionRequest()?.shown.id).toBe(next.id);
    });

    it.each([
      ["committed", (id: number) => commitStakePosition(id)],
      ["settled", (id: number) => settleStakePosition(id, "deactivate")],
    ])("should not start signing a %s request", (phase, moveTo) => {
      const request = open();
      act(() => moveTo(request.id));

      act(() => startSigningStakePosition(request.id));

      expect(phaseOf()).toBe(phase);
    });

    it("should not reopen an open request", () => {
      const { result } = renderHook(() => useShownStakePosition());
      const request = open();
      const shown = result.current;

      act(() => reopenStakePosition(request.id));

      expect(result.current).toBe(shown);
    });

    it("should keep the request going when the host cannot show the position", async () => {
      const request = open("earn");
      act(() => startSigningStakePosition(request.id));

      act(() => answerStakePositionUnavailable(request.id));
      await flushPromises();

      expect(request.onResult).not.toHaveBeenCalled();
      expect(phaseOf()).toBe("signing");
    });
  });

  it.each([
    ["dismissStakePosition", (id: number) => dismissStakePosition(id)],
    ["startSigningStakePosition", (id: number) => startSigningStakePosition(id)],
    ["commitStakePosition", (id: number) => commitStakePosition(id)],
    ["reopenStakePosition", (id: number) => reopenStakePosition(id)],
    ["settleStakePosition", (id: number) => settleStakePosition(id, "deactivate")],
    ["answerStakePositionUnavailable", (id: number) => answerStakePositionUnavailable(id)],
    ["abandonStakePosition", (id: number) => abandonStakePosition(id)],
  ])("should ignore %s with the id of a former request", async (_name, call) => {
    const former = open();
    const current = open();

    act(() => call(former.id));
    await flushPromises();

    expect(current.onResult).not.toHaveBeenCalled();
    expect(getStakePositionRequest()?.shown.id).toBe(current.id);
    expect(phaseOf()).toBe("open");
  });

  describe("useStakePositionRequester", () => {
    it("should open a request of its origin", () => {
      const { result: shown } = renderHook(() => useShownStakePosition());
      const { result: requester } = renderHook(() => useStakePositionRequester("earn"));

      act(() => {
        void requester.current(INPUT);
      });

      expect(shown.current.request).toMatchObject({ ...INPUT, origin: "earn" });
      expect(shown.current.phase).toBe("open");
    });

    it("should dismiss its own open request when its player unmounts", async () => {
      const player = renderHook(() => useStakePositionRequester("earn"));
      const onResult = jest.fn();
      act(() => {
        void player.result.current(INPUT).then(onResult);
      });

      player.unmount();
      await flushPromises();

      expect(onResult).toHaveBeenCalledWith({ action: null });
      expect(phaseOf()).toBe("removed");
    });

    it("should keep its own committed request when its player unmounts", async () => {
      const player = renderHook(() => useStakePositionRequester("earn"));
      const onResult = jest.fn();
      act(() => {
        void player.result.current(INPUT).then(onResult);
      });
      act(() => commitStakePosition(getStakePositionRequest()?.shown.id ?? -1));

      player.unmount();
      await flushPromises();

      expect(onResult).not.toHaveBeenCalled();
      expect(phaseOf()).toBe("committed");
    });

    it("should dismiss its own request being signed when its player unmounts", async () => {
      const player = renderHook(() => useStakePositionRequester("earn"));
      const onResult = jest.fn();
      act(() => {
        void player.result.current(INPUT).then(onResult);
      });
      act(() => startSigningStakePosition(getStakePositionRequest()?.shown.id ?? -1));

      player.unmount();
      await flushPromises();

      expect(onResult).toHaveBeenCalledWith({ action: null });
      expect(phaseOf()).toBe("removed");
    });

    it("should leave the request of another player when its player unmounts", async () => {
      const firstPlayer = renderHook(() => useStakePositionRequester("earn"));
      const secondPlayer = renderHook(() => useStakePositionRequester("earn"));
      const onResult = jest.fn();
      act(() => {
        void firstPlayer.result.current(INPUT);
      });
      act(() => {
        void secondPlayer.result.current(INPUT).then(onResult);
      });

      firstPlayer.unmount();
      await flushPromises();

      expect(onResult).not.toHaveBeenCalled();
      expect(phaseOf()).toBe("open");
    });
  });

  describe("useStakePositionOpener", () => {
    it("should open a request of its origin", () => {
      const { result: shown } = renderHook(() => useShownStakePosition());
      const { result: openPosition } = renderHook(() => useStakePositionOpener("account"));

      act(() => openPosition.current(INPUT));

      expect(shown.current.request).toMatchObject({ ...INPUT, origin: "account" });
      expect(shown.current.phase).toBe("open");
    });

    it("should open nothing and throw nothing while another position is committed", async () => {
      const committed = open("earn");
      act(() => {
        commitStakePosition(committed.id);
      });
      const { result: openPosition } = renderHook(() => useStakePositionOpener("account"));

      expect(() => act(() => openPosition.current(INPUT))).not.toThrow();
      await flushPromises();

      expect(getStakePositionRequest()?.shown).toMatchObject({ id: committed.id, origin: "earn" });
      expect(phaseOf()).toBe("committed");
    });

    it("should keep its request open when the screen that opened it unmounts", async () => {
      const screen = renderHook(() => useStakePositionOpener("account"));
      act(() => screen.result.current(INPUT));

      screen.unmount();
      await flushPromises();

      expect(getStakePositionRequest()?.shown).toMatchObject({ origin: "account" });
      expect(phaseOf()).toBe("open");
    });

    it("should return the same function on every render", () => {
      const { result, rerender } = renderHook(() => useStakePositionOpener("account"));
      const openPosition = result.current;

      rerender();

      expect(result.current).toBe(openPosition);
    });
  });

  describe("useShownStakePosition", () => {
    it("should keep the last request as closed once it is removed", () => {
      const { result } = renderHook(() => useShownStakePosition());
      const request = open();

      act(() => dismissStakePosition(request.id));

      expect(result.current).toEqual({
        request: expect.objectContaining({ id: request.id }),
        phase: "closed",
      });
    });

    it("should follow the phase of the request", () => {
      const { result } = renderHook(() => useShownStakePosition());
      const request = open();

      act(() => {
        commitStakePosition(request.id);
      });
      expect(result.current.phase).toBe("committed");

      act(() => settleStakePosition(request.id, "withdraw"));
      expect(result.current.phase).toBe("settled");
    });

    it("should show the requests of every origin", () => {
      const { result } = renderHook(() => useShownStakePosition());

      const request = open("account");

      expect(result.current.request?.id).toBe(request.id);
    });

    it("should show nothing to a surface mounted after the last request closed", () => {
      const request = open();
      act(() => dismissStakePosition(request.id));

      const { result } = renderHook(() => useShownStakePosition());

      expect(result.current).toEqual({ request: null, phase: "closed" });
    });

    it("should show the following phases of the request being signed", () => {
      const { result } = renderHook(() => useShownStakePosition());
      const request = open();

      act(() => startSigningStakePosition(request.id));
      expect(result.current.phase).toBe("signing");

      act(() => {
        commitStakePosition(request.id);
      });
      expect(result.current.phase).toBe("committed");
    });

    describe("once its surface is hidden", () => {
      it("should forget the closed request it released", () => {
        const { result } = renderHook(() => useShownStakePosition());
        const request = open();
        act(() => dismissStakePosition(request.id));

        act(() => releaseStakePosition(request.id));

        expect(result.current).toEqual({ request: null, phase: "closed" });
      });

      it("should keep a request still held", () => {
        const { result } = renderHook(() => useShownStakePosition());
        const request = open();

        act(() => releaseStakePosition(request.id));

        expect(result.current).toEqual({
          request: expect.objectContaining({ id: request.id }),
          phase: "open",
        });
      });

      it("should keep the closed request when it releases a former one", () => {
        const { result } = renderHook(() => useShownStakePosition());
        const former = open();
        const latest = open();
        act(() => dismissStakePosition(latest.id));

        act(() => releaseStakePosition(former.id));

        expect(result.current).toEqual({
          request: expect.objectContaining({ id: latest.id }),
          phase: "closed",
        });
      });

      it("should ignore the id of a request that was never made", () => {
        const { result } = renderHook(() => useShownStakePosition());
        const request = open();
        act(() => dismissStakePosition(request.id));

        act(() => releaseStakePosition(request.id + 1));

        expect(result.current).toEqual({
          request: expect.objectContaining({ id: request.id }),
          phase: "closed",
        });
      });

      it("should show the next request after a release", () => {
        const { result } = renderHook(() => useShownStakePosition());
        const first = open();
        act(() => dismissStakePosition(first.id));
        act(() => releaseStakePosition(first.id));

        const next = open();

        expect(result.current).toEqual({
          request: expect.objectContaining({ id: next.id }),
          phase: "open",
        });
      });
    });
  });

  describe("useIsStakePositionShown", () => {
    it("should be true from the request until its removal, whatever the phase", () => {
      const { result } = renderHook(() => useIsStakePositionShown());
      expect(result.current).toBe(false);

      const request = open();
      expect(result.current).toBe(true);
      act(() => {
        commitStakePosition(request.id);
      });
      expect(result.current).toBe(true);
      act(() => settleStakePosition(request.id, "deactivate"));
      expect(result.current).toBe(true);

      act(() => dismissStakePosition(request.id));
      expect(result.current).toBe(false);
    });
  });

  describe("a request bound to a signal", () => {
    it("should withdraw an unsigned request when the signal aborts", async () => {
      const controller = new AbortController();
      const { answer } = openUntil(controller.signal);

      act(() => controller.abort());

      await expect(answer).resolves.toEqual({ action: null });
      expect(getStakePositionRequest()).toBeNull();
    });

    it("should withdraw a request waiting for the device when the signal aborts", async () => {
      const controller = new AbortController();
      const { answer, id } = openUntil(controller.signal);
      act(() => startSigningStakePosition(id));

      act(() => controller.abort());

      await expect(answer).resolves.toEqual({ action: null });
      expect(getStakePositionRequest()).toBeNull();
    });

    it("should keep a signed request, which goes on to be broadcast, when the signal aborts", async () => {
      const controller = new AbortController();
      const { answer, id } = openUntil(controller.signal);
      act(() => {
        commitStakePosition(id);
      });

      act(() => controller.abort());
      expect(phaseOf()).toBe("committed");
      act(() => settleStakePosition(id, "deactivate"));

      await expect(answer).resolves.toEqual({ action: "deactivate" });
    });

    it("should dismiss a request whose signal aborted during the broadcast when it opens again", async () => {
      const controller = new AbortController();
      const { answer, id } = openUntil(controller.signal);
      act(() => {
        commitStakePosition(id);
      });
      act(() => controller.abort());
      expect(phaseOf()).toBe("committed");

      act(() => reopenStakePosition(id));

      await expect(answer).resolves.toEqual({ action: null });
      expect(getStakePositionRequest()).toBeNull();
    });

    it("should keep a successful result when the signal aborted during the broadcast", async () => {
      const controller = new AbortController();
      const { answer, id } = openUntil(controller.signal);
      act(() => {
        commitStakePosition(id);
      });
      act(() => controller.abort());

      act(() => settleStakePosition(id, "withdraw"));

      await expect(answer).resolves.toEqual({ action: "withdraw" });
      expect(phaseOf()).toBe("settled");
    });

    it("should still reopen a request whose signal did not abort", async () => {
      const controller = new AbortController();
      const { id } = openUntil(controller.signal);
      act(() => {
        commitStakePosition(id);
      });

      act(() => reopenStakePosition(id));

      expect(phaseOf()).toBe("open");
    });

    it("should open nothing for a signal that already aborted", async () => {
      const controller = new AbortController();
      controller.abort();

      const { answer } = openUntil(controller.signal);

      await expect(answer).resolves.toEqual({ action: null });
      expect(getStakePositionRequest()).toBeNull();
    });

    it("should not withdraw a later request when a settled one's signal aborts", async () => {
      const controller = new AbortController();
      const first = openUntil(controller.signal);
      act(() => dismissStakePosition(first.id));
      await first.answer;
      const next = open();

      act(() => controller.abort());

      expect(getStakePositionRequest()?.shown.id).toBe(next.id);
    });
  });
});

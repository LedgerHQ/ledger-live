/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { IDLE_SPONSORED_STATE } from "./fixtures/state";
import { SPONSORED_PHASE, type SponsoredPhase, type SponsoredState } from "./types";
import { useSponsoredTransfer } from "./useSponsoredTransfer";

const sendTransfer = jest.fn();
const broadcast = jest.fn();
const signedOperation = { signature: "signed-c" } as SignedOperation;
const sent = { id: "op-sent" } as Operation;

const TRANSFER: SponsoredState = {
  ...IDLE_SPONSORED_STATE,
  phase: SPONSORED_PHASE.TRANSFER,
  paymentTxId: "txA",
};

const render = (initial: SponsoredState) =>
  renderHook(({ state }) => useSponsoredTransfer(broadcast, state, { sendTransfer }), {
    initialProps: { state: initial },
  });

beforeEach(() => {
  jest.resetAllMocks();
  broadcast.mockResolvedValue(sent);
  sendTransfer.mockResolvedValue(sent);
});

describe("useSponsoredTransfer", () => {
  it.each<SponsoredPhase>([SPONSORED_PHASE.IDLE, SPONSORED_PHASE.FAILED])(
    "leaves the broadcast of a send opened in %s as is",
    async phase => {
      const { result } = render({ ...TRANSFER, phase });

      await result.current.broadcast(signedOperation);

      expect(result.current.rentedTransfer).toBeNull();
      expect(broadcast).toHaveBeenCalledWith(signedOperation);
      expect(sendTransfer).not.toHaveBeenCalled();
    },
  );

  it("sends the transfer through the rent that paid for it", async () => {
    const { result } = render(TRANSFER);

    await expect(result.current.broadcast(signedOperation)).resolves.toBe(sent);

    expect(result.current.rentedTransfer).toEqual({ paymentTxId: "txA", sentOperation: null });
    expect(sendTransfer).toHaveBeenCalledWith(signedOperation, "txA", broadcast);
    expect(broadcast).not.toHaveBeenCalled();
  });

  it("hands over a transfer sent before, to settle it", () => {
    const { result } = render({
      ...TRANSFER,
      unresolvedTransfer: { txId: "txC", signedOperation, refused: false },
    });

    expect(result.current.rentedTransfer).toEqual({
      paymentTxId: "txA",
      sentOperation: signedOperation,
    });
  });

  it("keeps the rent it opened with while the flow moves on", () => {
    const { result, rerender } = render(TRANSFER);
    const opened = result.current.rentedTransfer;

    rerender({ state: { ...TRANSFER, paymentTxId: "txB" } });
    rerender({ state: { ...TRANSFER, phase: SPONSORED_PHASE.DONE } });

    expect(result.current.rentedTransfer).toBe(opened);
  });
});

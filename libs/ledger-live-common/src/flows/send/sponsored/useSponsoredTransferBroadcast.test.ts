/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import BigNumber from "bignumber.js";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import {
  fromOperationRaw,
  toOperationRaw,
} from "@ledgerhq/ledger-wallet-framework/serialization/index";
import { getPendingNativeSpent } from "../../../bridge/generic-coin-framework/utils";
import { TRX_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { SPONSORED_PHASE, type SponsoredState } from "./types";
import { useSponsoredTransferBroadcast } from "./useSponsoredTransferBroadcast";

const SIGNED = { signature: "0xsigned" } as SignedOperation;
const OPERATION = {
  id: "txC",
  transactionRaw: { family: "tron", sponsored: true },
} as unknown as Operation;

const broadcastWith = (
  state: Pick<SponsoredState, "phase" | "boundOffer">,
  operation: Operation = OPERATION,
) => {
  const broadcast = jest.fn().mockResolvedValue(operation);
  const { result } = renderHook(() => useSponsoredTransferBroadcast(broadcast, state));
  return result.current(SIGNED);
};

describe("useSponsoredTransferBroadcast", () => {
  it("records on the transfer the TRX approved for it", async () => {
    const operation = await broadcastWith({
      phase: SPONSORED_PHASE.TRANSFER,
      boundOffer: TRX_APPROVED_OFFER,
    });

    expect(operation).toEqual({
      id: "txC",
      transactionRaw: { family: "tron", sponsored: true, sponsoredBurn: "132000" },
    });
  });

  it("keeps that TRX locked after the pending transfer is saved and loaded", async () => {
    const transfer = {
      ...OPERATION,
      accountId: "tron",
      type: "FEES",
      date: new Date(0),
      value: new BigNumber(500_000),
      fee: new BigNumber(500_000),
      senders: [],
      recipients: [],
      extra: {},
    } as unknown as Operation;
    const operation = await broadcastWith(
      { phase: SPONSORED_PHASE.TRANSFER, boundOffer: TRX_APPROVED_OFFER },
      transfer,
    );

    const saved = JSON.parse(JSON.stringify(toOperationRaw(operation)));

    expect(getPendingNativeSpent([fromOperationRaw(saved, "tron")]).toString()).toBe("132000");
  });

  it.each<[string, Pick<SponsoredState, "phase" | "boundOffer">]>([
    ["a send outside the sponsored transfer", { phase: SPONSORED_PHASE.IDLE, boundOffer: null }],
    ["a transfer with no approved offer", { phase: SPONSORED_PHASE.TRANSFER, boundOffer: null }],
  ])("leaves %s as is", async (_, state) => {
    expect(await broadcastWith(state)).toBe(OPERATION);
  });

  it("leaves an operation that carries no transaction as is", async () => {
    const bare = { id: "txC" } as Operation;

    expect(
      await broadcastWith(
        { phase: SPONSORED_PHASE.TRANSFER, boundOffer: TRX_APPROVED_OFFER },
        bare,
      ),
    ).toBe(bare);
  });
});

import { Address, type Builder, beginCell } from "@ton/core";
import { JettonOpCode } from "../../constants";
import type { TonTrace, TonTransaction } from "../../network/types";
import {
  OWNER_JETTON_WALLET_RAW,
  OWNER_RAW,
  PEER_RAW,
  bouncedDeliveryTrace,
  excessRefundTx,
  jettonIn,
  jettonOut,
  jettonOutTrace,
  jettonSendTx,
  rejectedReceiptTrace,
  rejectedSendTrace,
  runningSendTrace,
  undeliveredTrace,
} from "../../test/history.fixtures";
import { jettonDeliveryFailed, jettonTransferOrders, rejectedJettonTransfer } from "../traces";

const asTrace = (trace: unknown) => trace as TonTrace;
const asTx = (tx: unknown) => tx as TonTransaction;

const [transferOrder] = jettonSendTx.out_msgs;
const withOrderBody = (body: string) =>
  asTx({
    ...jettonSendTx,
    out_msgs: [{ ...transferOrder, message_content: { ...transferOrder.message_content, body } }],
  });

const transferUpToForwardPayload = () =>
  beginCell()
    .storeUint(JettonOpCode.Transfer, 32)
    .storeUint(0, 64)
    .storeCoins(7n)
    .storeAddress(Address.parse(PEER_RAW))
    .storeAddress(Address.parse(OWNER_RAW))
    .storeMaybeRef(null)
    .storeCoins(1n);
const toBody = (cell: Builder) => cell.endCell().toBoc().toString("base64");

describe("jettonDeliveryFailed", () => {
  it("sees a delivered transfer succeed, though the recipient's notification aborted", () => {
    expect(jettonDeliveryFailed(asTrace(jettonOutTrace), jettonOut.transaction_hash)).toBe(false);
  });

  it.each(["restored", "lost", "running"] as const)(
    "fails a delivery the receiving jetton wallet rejected, whatever its bounce did (%s)",
    restoration => {
      expect(
        jettonDeliveryFailed(
          asTrace(bouncedDeliveryTrace(restoration)),
          jettonOut.transaction_hash,
        ),
      ).toBe(true);
    },
  );

  it("fails a receipt the owner's jetton wallet rejected", () => {
    expect(jettonDeliveryFailed(asTrace(rejectedReceiptTrace), jettonIn.transaction_hash)).toBe(
      true,
    );
  });

  it("waits for a rejected delivery the indexer has yet to commit, though the trace is complete", () => {
    const trace = bouncedDeliveryTrace("restored");
    const transactions: Record<string, object> = trace.transactions;
    const deliveryHash = trace.trace.children[0].children[0].tx_hash;
    const uncommitted = asTrace({
      ...trace,
      transactions: {
        ...transactions,
        [deliveryHash]: { ...transactions[deliveryHash], mc_block_seqno: null },
      },
    });

    expect(jettonDeliveryFailed(uncommitted, jettonOut.transaction_hash)).toBeUndefined();
  });

  it("waits for a delivery the trace has yet to run, and settles it as delivered once complete", () => {
    expect(
      jettonDeliveryFailed(asTrace(undeliveredTrace(true)), jettonOut.transaction_hash),
    ).toBeUndefined();
    expect(jettonDeliveryFailed(asTrace(undeliveredTrace(false)), jettonOut.transaction_hash)).toBe(
      false,
    );
  });
});

describe("jettonTransferOrders", () => {
  it("lists the transactions that ordered one jetton transfer, with the trace that ran it", () => {
    expect(jettonTransferOrders([asTx(jettonSendTx), asTx(excessRefundTx)])).toEqual([
      { tx: jettonSendTx, traceId: jettonSendTx.trace_id },
    ]);
  });

  it("skips a transaction that ordered several jetton transfers", () => {
    const batch = asTx({ ...jettonSendTx, out_msgs: [transferOrder, transferOrder] });

    expect(jettonTransferOrders([batch])).toEqual([]);
  });

  it("skips a transaction whose jetton transfer order does not decode", () => {
    const truncated = withOrderBody(toBody(transferUpToForwardPayload()));

    expect(jettonTransferOrders([truncated])).toEqual([]);
  });
});

describe("rejectedJettonTransfer", () => {
  it("reads a transfer the owner's jetton wallet rejected from the body of its order", () => {
    expect(rejectedJettonTransfer(asTx(jettonSendTx), asTrace(rejectedSendTrace))).toEqual({
      jettonWallet: OWNER_JETTON_WALLET_RAW,
      amount: 5000000000n,
      destination: PEER_RAW,
      comment: "Sending NOT",
      rejection: rejectedSendTrace.transactions[jettonOut.transaction_hash],
    });
  });

  it("finds no rejection in a transfer the jetton wallet ran", () => {
    expect(rejectedJettonTransfer(asTx(jettonSendTx), asTrace(jettonOutTrace))).toBeNull();
  });

  it("waits for a jetton wallet the trace has yet to run", () => {
    expect(rejectedJettonTransfer(asTx(jettonSendTx), asTrace(runningSendTrace))).toBeUndefined();
  });

  it("finds no rejection in a transaction that ordered no jetton transfer", () => {
    expect(rejectedJettonTransfer(asTx(excessRefundTx), asTrace(rejectedSendTrace))).toBeNull();
  });

  it("skips an order whose body is no jetton transfer", () => {
    const commentBody = beginCell()
      .storeUint(0, 32)
      .storeStringTail("not a transfer")
      .endCell()
      .toBoc()
      .toString("base64");

    expect(rejectedJettonTransfer(withOrderBody(commentBody), asTrace(rejectedSendTrace))).toBe(
      null,
    );
  });

  it.each([
    ["no forward payload selector", (body: Builder) => body],
    ["a forward payload reference it does not hold", (body: Builder) => body.storeBit(true)],
  ])("skips an order whose transfer has %s", (_, finish) => {
    const truncated = toBody(finish(transferUpToForwardPayload()));

    expect(rejectedJettonTransfer(withOrderBody(truncated), asTrace(rejectedSendTrace))).toBeNull();
  });

  it("reads the comment of a forward payload stored inline", () => {
    const inlinePayloadBody = toBody(
      transferUpToForwardPayload().storeBit(false).storeUint(0, 32).storeStringTail("inline"),
    );

    expect(
      rejectedJettonTransfer(withOrderBody(inlinePayloadBody), asTrace(rejectedSendTrace)),
    ).toEqual(expect.objectContaining({ amount: 7n, comment: "inline" }));
  });

  it("reads no text from a binary comment", () => {
    const binaryCommentBody = toBody(
      transferUpToForwardPayload()
        .storeBit(false)
        .storeUint(0, 32)
        .storeUint(0xff, 8)
        .storeStringTail("binary"),
    );

    expect(
      rejectedJettonTransfer(withOrderBody(binaryCommentBody), asTrace(rejectedSendTrace)),
    ).toEqual(expect.objectContaining({ amount: 7n, comment: "" }));
  });
});

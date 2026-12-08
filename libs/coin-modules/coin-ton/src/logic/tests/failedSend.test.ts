import { beginCell } from "@ton/core";
import type { TonTransaction } from "../../network/types";
import {
  OWNER_JETTON_WALLET,
  PEER,
  abortedSendRetryTx,
  abortedSendTx,
  jettonNotifyTx,
  jettonSendTx,
  skippedSendTx,
} from "../../test/history.fixtures";
import { failedSendRecipients, mergeFailedAttempts } from "../failedSend";
import { DEFAULT_SUBWALLET_ID } from "../transferBody";

const asTx = (tx: unknown) => tx as TonTransaction;

const withSignedBody = (body: string) =>
  asTx({
    ...skippedSendTx,
    in_msg: {
      ...skippedSendTx.in_msg,
      message_content: { ...skippedSendTx.in_msg.message_content, body },
    },
  });

describe("failedSendRecipients", () => {
  it.each([
    ["a jetton send whose message skipped without aborting", skippedSendTx, OWNER_JETTON_WALLET],
    ["a non-bounceable send max whose message failed and aborted", abortedSendTx, PEER],
  ])(
    "reads the recipient of %s, bounceable as its signed message flagged it",
    (_, tx, recipient) => {
      expect(failedSendRecipients(asTx(tx))).toEqual([recipient]);
    },
  );

  it("finds no failure in a send whose message left", () => {
    expect(failedSendRecipients(asTx(jettonSendTx))).toBeUndefined();
  });

  it("finds no failure in a receipt credited by an aborted transaction", () => {
    expect(failedSendRecipients(asTx(jettonNotifyTx))).toBeUndefined();
  });

  it("finds no failure in a signed message that asked for no send", () => {
    const ranEverything = asTx({
      ...skippedSendTx,
      description: {
        ...skippedSendTx.description,
        action: { ...skippedSendTx.description.action, skipped_actions: 0 },
      },
    });

    expect(failedSendRecipients(ranEverything)).toBeUndefined();
  });

  it("ignores a signed message other than a simple send, such as a plugin's", () => {
    const installPlugin = beginCell()
      .storeBuffer(Buffer.alloc(64))
      .storeUint(DEFAULT_SUBWALLET_ID, 32)
      .storeUint(0, 32)
      .storeUint(3, 32)
      .storeUint(2, 8)
      .endCell()
      .toBoc()
      .toString("base64");

    expect(failedSendRecipients(withSignedBody(installPlugin))).toBeUndefined();
  });

  it("ignores a signed message it cannot read", () => {
    expect(failedSendRecipients(withSignedBody("AAAA"))).toBeUndefined();
  });
});

describe("mergeFailedAttempts", () => {
  it("merges the failed attempts of a signed message into the newest, charged the fees of all", () => {
    const successfulReplay = asTx({
      ...jettonSendTx,
      in_msg: { ...jettonSendTx.in_msg, hash: abortedSendTx.in_msg.hash },
    });
    const history = [abortedSendTx, successfulReplay, abortedSendRetryTx, jettonNotifyTx].map(asTx);

    expect(mergeFailedAttempts(history)).toEqual([
      successfulReplay,
      { ...abortedSendRetryTx, total_fees: "5201342" },
      jettonNotifyTx,
    ]);
  });
});

// Trimmed mainnet responses for UQCOvQ…fLfV4 (the bridge dataset account): a NOT jetton sent with
// its TON leg, the excess refund, and a NOT jetton received with its notification. The failure
// cases at the end are derived from them.

import { Address, SendMode, beginCell } from "@ton/core";
import { buildTransferBody } from "../logic/transferBody";

export const OWNER = "UQCOvQLYvTcbi5tL9MaDNzuVl3-J3vATimNm9yO5XPafLfV4";
export const OWNER_PUBLIC_KEY = "86196cb40cd25e9e696bc808e3f2c074ce0b39f2a2a9d482a68eafef86e4a060";
export const OWNER_RAW = "0:8EBD02D8BD371B8B9B4BF4C683373B95977F89DEF0138A6366F723B95CF69F2D";
export const OWNER_JETTON_WALLET_RAW =
  "0:E80F7EE57FAD53DAF48BD4BA45F70B374826DCBD3E77FF99EE55DEDD18721DC6";
export const OWNER_JETTON_WALLET = Address.parse(OWNER_JETTON_WALLET_RAW).toString({
  urlSafe: true,
  bounceable: true,
});
export const PEER_RAW = "0:7463A06D9D14BDAC8257A6C4C717384417CDD76B87B9C810CEACF10E6A1EBAAC";
export const PEER = Address.parse(PEER_RAW).toString({ urlSafe: true, bounceable: false });
export const PEER_JETTON_WALLET_RAW =
  "0:862F4D6E395D40C5F13FFA95EA203DB04FF755AD971D1B1B14CBA19750B47BDE";
export const NOT_MASTER_RAW = "0:2F956143C461769579BAEF2E32CC2D7BC18283F40D20BB03E432CD603AC33FFC";
export const NOT_MASTER = "EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT";

const compute = { skipped: false, success: true, exit_code: 0 };
const action = (created: number) => ({
  success: true,
  tot_actions: created,
  skipped_actions: 0,
  msgs_created: created,
});

const SEND_TRACE_ID = "xPDVakqj5a0mcix8dsTNyr4oKD0HWhk0nglfOULUFmQ=";
const RECEIPT_TRACE_ID = "wXhHx7ut8dzwtMQlZRka1krvUghK8V6Vj78NtweFAgk=";

export const excessRefundTx = {
  account: OWNER_RAW,
  hash: "t9vXEYLHjR3b40v4hPJQJCZRJDXhdhWiWuhzeKIIY9Y=",
  lt: "48954552000001",
  now: 1725542870,
  mc_block_seqno: 40170325,
  total_fees: "396410",
  trace_id: SEND_TRACE_ID,
  description: { aborted: false, compute_ph: compute, action: action(0) },
  in_msg: {
    hash: "OJbEyEj9+B9yyqkALjMDPHMj2TActki/I5nXxyb0DW4=",
    source: PEER_JETTON_WALLET_RAW,
    destination: OWNER_RAW,
    value: "89965561",
    opcode: "0xd53276db",
    message_content: { decoded: { "@type": "excess", query_id: "0" } },
  },
  out_msgs: [],
};

export const jettonSendTx = {
  account: OWNER_RAW,
  hash: SEND_TRACE_ID,
  lt: "48954541000001",
  now: 1725542832,
  mc_block_seqno: 40170315,
  total_fees: "2600565",
  trace_id: SEND_TRACE_ID,
  description: { aborted: false, compute_ph: compute, action: action(1) },
  in_msg: {
    hash: "0J2ClZ4ywxSMQRevw1X0edMaUB874he0oVVmTsN4I7Y=",
    source: null,
    destination: OWNER_RAW,
    value: null,
    message_content: {
      body: "te6cckEBBAEA8gABnBVugAsi9Urn4pbyFWZkPHU5xuISeJLKZfApk/T8Ji7FHzoPH7BmSj0KStRqJz9O0nQlbnl2Qg03lgFAz/jPsgIpqaMXZtmx0wAAAAIAAwEBaGIAdAe/cr/Wqe16RepdIvuFm6QTbl6fO//M9yrvbow5DuMgL68IAAAAAAAAAAAAAAAAAAECAawPin6lAAAAAAAAAABQEqBfIAgA6MdA2zope1kEr02Jji5wiC+brtcPc5AhnVniHNQ9dVkAI69Ati9NxuLm0v0xoM3O5WXf4ne8BOKY2b3I7lc9p8tCAwMAHgAAAABTZW5kaW5nIE5PVI5t/VU=",
      decoded: { "@type": "wallet_signed_v4" },
    },
  },
  out_msgs: [
    {
      hash: "8XFt8ApfGhsr/1B6YxFZLpVmWsTttIR4rvtkBusmQvQ=",
      source: OWNER_RAW,
      destination: OWNER_JETTON_WALLET_RAW,
      value: "100000000",
      fwd_fee: "535471",
      ihr_fee: "0",
      opcode: "0x0f8a7ea5",
      bounce: true,
      message_content: {
        body: "te6cckEBAgEAagABrA+KfqUAAAAAAAAAAFASoF8gCADox0DbOil7WQSvTYmOLnCIL5uu1w9zkCGdWeIc1D11WQAjr0C2L03G4ubS/TGgzc7lZd/id7wE4pjZvcjuVz2ny0IDAQAeAAAAAFNlbmRpbmcgTk9UDMPYTg==",
        decoded: { "@type": "jetton_transfer" },
      },
    },
  ],
};

export const jettonNotifyTx = {
  account: OWNER_RAW,
  hash: "l1j2L+JrLu9MCpAJorHUbp8UtA9aMyQKrQ4zLKO7o8A=",
  lt: "48954505000001",
  now: 1725542692,
  mc_block_seqno: 40170280,
  total_fees: "2617007",
  trace_id: RECEIPT_TRACE_ID,
  description: { aborted: true, compute_ph: { skipped: true, reason: "no_gas" }, action: null },
  in_msg: {
    hash: "a5ldjLyYtquGurSNnSF9Zmp3dEN4vnlermBnmvCxgd4=",
    source: OWNER_JETTON_WALLET_RAW,
    destination: OWNER_RAW,
    value: "1",
    opcode: "0x7362d09c",
    message_content: { decoded: { "@type": "jetton_notify" } },
  },
  out_msgs: [],
};

export const jettonOut = {
  query_id: "0",
  source: OWNER_RAW,
  destination: PEER_RAW,
  amount: "5000000000",
  source_wallet: OWNER_JETTON_WALLET_RAW,
  jetton_master: NOT_MASTER_RAW,
  transaction_hash: "I3buHLzERZd6whX8lFxllLqTzMWC3WMgFJHrWHffKfI=",
  transaction_lt: "48954545000001",
  transaction_now: 1725542848,
  response_destination: OWNER_RAW,
  custom_payload: null,
  forward_ton_amount: "1",
  forward_payload: "te6cckEBAQEAEQAAHgAAAABTZW5kaW5nIE5PVCs8d98=",
  trace_id: SEND_TRACE_ID,
};

export const jettonIn = {
  query_id: "2910909431182194933",
  source: PEER_RAW,
  destination: OWNER_RAW,
  amount: "40000000000",
  source_wallet: PEER_JETTON_WALLET_RAW,
  jetton_master: NOT_MASTER_RAW,
  transaction_hash: "XgQwQjYWAOd2o+4chBrfLnjlAf4wVjnnTPcDrmBKAaM=",
  transaction_lt: "48954497000001",
  transaction_now: 1725542663,
  response_destination: PEER_RAW,
  custom_payload: null,
  forward_ton_amount: "1",
  forward_payload: null,
  trace_id: RECEIPT_TRACE_ID,
};

const traced = (
  account: string,
  hash: string,
  [lt, now, mc_block_seqno]: [string, number, number],
  aborted: boolean,
  in_msg: { hash: string; opcode: string | null; bounced?: boolean | null },
) => ({ account, hash, lt, now, mc_block_seqno, description: { aborted }, in_msg });

const PEER_DELIVERY_HASH = "Ko+RkyaPKbCIRT0GRYaMj/vErnZO5dFliDRIR+5om+M=";
const PEER_NOTIFY_HASH = "KGZ4G/DVdIW1zVwcYpZnVgSxypbxk5S5/pgTCpipYSY=";
const OWNER_RECEIPT_HASH = "RacwkOQTm7aftPgHwjANGZuHl39NBAKmAAT/qKZgjzY=";

/** The peer's notification aborts (1 nanoton, no gas) inside this successful transfer. */
export const jettonOutTrace = {
  trace_id: jettonOut.trace_id,
  is_incomplete: false,
  trace: {
    tx_hash: jettonSendTx.hash,
    in_msg_hash: jettonSendTx.in_msg.hash,
    children: [
      {
        tx_hash: jettonOut.transaction_hash,
        in_msg_hash: jettonSendTx.out_msgs[0].hash,
        children: [
          {
            tx_hash: PEER_DELIVERY_HASH,
            in_msg_hash: "PILXENElDU3qeII7lcZhgLwoXh7tYW0J4a1nM4LODu8=",
            children: [
              { tx_hash: excessRefundTx.hash, in_msg_hash: excessRefundTx.in_msg.hash },
              {
                tx_hash: PEER_NOTIFY_HASH,
                in_msg_hash: "PjZVMOPY64z18b1IylOVtgOpbojSCxWCvl039dhyQGs=",
              },
            ],
          },
        ],
      },
    ],
  },
  transactions: {
    [jettonSendTx.hash]: traced(
      OWNER_RAW,
      jettonSendTx.hash,
      [jettonSendTx.lt, jettonSendTx.now, 40170315],
      false,
      { hash: jettonSendTx.in_msg.hash, opcode: null },
    ),
    [jettonOut.transaction_hash]: traced(
      OWNER_JETTON_WALLET_RAW,
      jettonOut.transaction_hash,
      [jettonOut.transaction_lt, jettonOut.transaction_now, 40170319],
      false,
      { hash: jettonSendTx.out_msgs[0].hash, opcode: "0x0f8a7ea5", bounced: false },
    ),
    [PEER_DELIVERY_HASH]: traced(
      PEER_JETTON_WALLET_RAW,
      PEER_DELIVERY_HASH,
      ["48954550000001", 1725542863, 40170323],
      false,
      {
        hash: "PILXENElDU3qeII7lcZhgLwoXh7tYW0J4a1nM4LODu8=",
        opcode: "0x178d4519",
        bounced: false,
      },
    ),
    [excessRefundTx.hash]: traced(
      OWNER_RAW,
      excessRefundTx.hash,
      [excessRefundTx.lt, excessRefundTx.now, 40170325],
      false,
      { hash: excessRefundTx.in_msg.hash, opcode: "0xd53276db", bounced: false },
    ),
    [PEER_NOTIFY_HASH]: traced(
      PEER_RAW,
      PEER_NOTIFY_HASH,
      ["48954553000001", 1725542876, 40170327],
      true,
      {
        hash: "PjZVMOPY64z18b1IylOVtgOpbojSCxWCvl039dhyQGs=",
        opcode: "0x7362d09c",
        bounced: false,
      },
    ),
  },
};

export const jettonInTrace = {
  trace_id: jettonIn.trace_id,
  is_incomplete: false,
  trace: {
    tx_hash: jettonIn.trace_id,
    in_msg_hash: "4rn19825AhbJUkHmXnrjOBsp1+60RxhNXgkbBEsCN5o=",
    children: [
      {
        tx_hash: jettonIn.transaction_hash,
        in_msg_hash: "967vrGbMANkqO72SpltAI3InPvp2lUhGM3860TW4XGM=",
        children: [
          {
            tx_hash: OWNER_RECEIPT_HASH,
            in_msg_hash: "JtiPAK/7xOwvamXCTUkofb6s7RKaAUTNP3k7LaowaI8=",
            children: [{ tx_hash: jettonNotifyTx.hash, in_msg_hash: jettonNotifyTx.in_msg.hash }],
          },
        ],
      },
    ],
  },
  transactions: {
    [jettonIn.trace_id]: traced(
      PEER_RAW,
      jettonIn.trace_id,
      ["48954490000001", 1725542640, 40170267],
      false,
      {
        hash: "4rn19825AhbJUkHmXnrjOBsp1+60RxhNXgkbBEsCN5o=",
        opcode: "0x18cadca0",
      },
    ),
    [jettonIn.transaction_hash]: traced(
      PEER_JETTON_WALLET_RAW,
      jettonIn.transaction_hash,
      [jettonIn.transaction_lt, jettonIn.transaction_now, 40170273],
      false,
      {
        hash: "967vrGbMANkqO72SpltAI3InPvp2lUhGM3860TW4XGM=",
        opcode: "0x0f8a7ea5",
        bounced: false,
      },
    ),
    [OWNER_RECEIPT_HASH]: traced(
      OWNER_JETTON_WALLET_RAW,
      OWNER_RECEIPT_HASH,
      ["48954503000001", 1725542680, 40170276],
      false,
      {
        hash: "JtiPAK/7xOwvamXCTUkofb6s7RKaAUTNP3k7LaowaI8=",
        opcode: "0x178d4519",
        bounced: false,
      },
    ),
    [jettonNotifyTx.hash]: traced(
      OWNER_RAW,
      jettonNotifyTx.hash,
      [jettonNotifyTx.lt, jettonNotifyTx.now, 40170280],
      true,
      { hash: jettonNotifyTx.in_msg.hash, opcode: "0x7362d09c", bounced: false },
    ),
  },
};

// Derived failure cases.

const BOUNCE_OPCODE = "0xffffffff";
const bounceTo = (account: string, hash: string, aborted: boolean, height: number) =>
  traced(account, hash, ["48954560000001", 1725542900, height], aborted, {
    hash: `${hash}-message`,
    opcode: BOUNCE_OPCODE,
    bounced: true,
  });

/** The peer's jetton wallet rejects the delivery; the bounce gives the jettons back, or not. */
export const bouncedDeliveryTrace = (restoration: "restored" | "lost" | "running") => {
  const restorationHash = "restoration-of-the-sender-wallet";
  const delivery = jettonOutTrace.transactions[PEER_DELIVERY_HASH];
  return {
    ...jettonOutTrace,
    is_incomplete: restoration === "running",
    trace: {
      ...jettonOutTrace.trace,
      children: [
        {
          ...jettonOutTrace.trace.children[0],
          children: [
            {
              tx_hash: PEER_DELIVERY_HASH,
              in_msg_hash: delivery.in_msg.hash,
              children:
                restoration === "running"
                  ? []
                  : [{ tx_hash: restorationHash, in_msg_hash: `${restorationHash}-message` }],
            },
          ],
        },
      ],
    },
    transactions: {
      [jettonSendTx.hash]: jettonOutTrace.transactions[jettonSendTx.hash],
      [jettonOut.transaction_hash]: jettonOutTrace.transactions[jettonOut.transaction_hash],
      [PEER_DELIVERY_HASH]: { ...delivery, description: { aborted: true } },
      ...(restoration === "running"
        ? {}
        : {
            [restorationHash]: bounceTo(
              OWNER_JETTON_WALLET_RAW,
              restorationHash,
              restoration === "lost",
              40170330,
            ),
          }),
    },
  };
};

/** The owner's jetton wallet rejects a delivery to it. */
export const rejectedReceiptTrace = {
  ...jettonInTrace,
  transactions: {
    ...jettonInTrace.transactions,
    [OWNER_RECEIPT_HASH]: {
      ...jettonInTrace.transactions[OWNER_RECEIPT_HASH],
      description: { aborted: true },
    },
  },
};

/** The send's trace without the delivery to the peer's jetton wallet, still running or not. */
export const undeliveredTrace = (is_incomplete: boolean) => ({
  ...jettonOutTrace,
  is_incomplete,
  trace: {
    ...jettonOutTrace.trace,
    children: [{ ...jettonOutTrace.trace.children[0], children: [] }],
  },
});

/** The send's trace while the owner's jetton wallet has yet to run the transfer. */
export const runningSendTrace = {
  ...jettonOutTrace,
  is_incomplete: true,
  trace: { ...jettonOutTrace.trace, children: [] },
  transactions: { [jettonSendTx.hash]: jettonOutTrace.transactions[jettonSendTx.hash] },
};

/** The owner's jetton wallet rejects the transfer (not enough jettons) and bounces the TON back. */
export const rejectedSendTrace = {
  ...jettonOutTrace,
  trace: {
    ...jettonOutTrace.trace,
    children: [
      {
        tx_hash: jettonOut.transaction_hash,
        in_msg_hash: jettonSendTx.out_msgs[0].hash,
        children: [{ tx_hash: "ton-bounce-refund", in_msg_hash: "ton-bounce-refund-message" }],
      },
    ],
  },
  transactions: {
    [jettonSendTx.hash]: jettonOutTrace.transactions[jettonSendTx.hash],
    [jettonOut.transaction_hash]: {
      ...jettonOutTrace.transactions[jettonOut.transaction_hash],
      description: { aborted: true },
    },
    "ton-bounce-refund": bounceTo(OWNER_RAW, "ton-bounce-refund", false, 40170321),
  },
};

const signedSendTx = {
  ...jettonSendTx,
  hash: "signed-send-that-sent-nothing",
  trace_id: "signed-send-that-sent-nothing",
  out_msgs: [],
};

/** Send mode 3 skips a message the wallet cannot pay for, without aborting. */
export const skippedSendTx = {
  ...signedSendTx,
  description: {
    aborted: false,
    compute_ph: compute,
    action: { success: true, tot_actions: 1, skipped_actions: 1, msgs_created: 0 },
  },
};

const unsignedSendMax = buildTransferBody({
  seqno: 3,
  validUntil: 1725542890,
  sendMode: SendMode.CARRY_ALL_REMAINING_BALANCE,
  to: Address.parse(PEER_RAW),
  bounce: false,
  amount: 0n,
  payload: null,
});
const signedSendMax = beginCell()
  .storeBuffer(Buffer.alloc(64))
  .storeSlice(unsignedSendMax.beginParse())
  .endCell()
  .toBoc()
  .toString("base64");

/** A send max (mode 128, without +2) whose action fails aborts, leaving its seqno unused. */
export const abortedSendTx = {
  ...signedSendTx,
  hash: "send-max-that-aborted",
  trace_id: "send-max-that-aborted",
  in_msg: {
    ...signedSendTx.in_msg,
    hash: "c2lnbmVkIHNlbmQgbWF4IG1lc3NhZ2U=",
    message_content: { body: signedSendMax, decoded: { "@type": "wallet_signed_v4" } },
  },
  description: {
    aborted: true,
    compute_ph: compute,
    action: { success: false, tot_actions: 1, skipped_actions: 0, msgs_created: 0 },
  },
};

/** Validators run the same signed message again, its seqno being unused. */
export const abortedSendRetryTx = {
  ...abortedSendTx,
  hash: "send-max-that-aborted-again",
  trace_id: "send-max-that-aborted-again",
  lt: "48954546000001",
  now: abortedSendTx.now + 5,
  mc_block_seqno: abortedSendTx.mc_block_seqno + 1,
  total_fees: "2600777",
};

import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import test, { afterEach, beforeEach } from "node:test";
import { SigningKey, computeAddress } from "ethers";
import {
  expectRentOrderedFromFake,
  expectUsdtTransferBroadcastToFake,
  FAKE_TRONIFY_MAX,
  FAKE_TRONIFY_TRX_RENT,
  fakeTronifyCoinConfig,
  startFakeTronify,
  TRONIFY_E2E_PAYEES,
  type FakeTronify,
} from "./fakeServer";
import {
  base58ToHex,
  decodeTrxTransfer,
  encodeRentPaymentRawData,
  encodeTrxRentPaymentRawData,
  hexToBase58,
  tronTxId,
} from "./txA";

const PAYER = "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM";
const UNKNOWN_ACCOUNT = "TYVnihygBiy6ZY4vYNzAcK9yMvAmYPhuVq";
// TronGrid answers this one with a body that isn't JSON.
const MALFORMED_ACCOUNT = "TMalformedAccount";
const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const USDC = "TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8";
// Not the fake's own 600, so a test can tell TronGrid's value from the fake's.
const UPSTREAM_FREE_NET = 1_500;

// What coin-tron sends for a 64285-energy, 10-minute rental.
const ORDER_REQUEST = {
  orderType: "ENERGY",
  tradeType: "fastTrade",
  fromAddress: PAYER,
  pledgeAddress: PAYER,
  pledgeNum: 64_285,
  pledgeDay: "0",
  pledgeHour: "0",
  pledgeMinute: "10",
  extraTrxNum: "0.8",
  sourceFlag: "ledger-live",
};

// Keys of the real queryPreorderInfo / addTronRentRecord responses captured on 2026-10-15.
const QUOTE_KEYS = [
  "fromAddress",
  "pledgeAddress",
  "pledgeDay",
  "pledgeHour",
  "pledgeMinute",
  "source",
  "orderType",
  "orderPrice",
  "pledgeNum",
  "pledgeTrxNum",
  "usdtModeAvailable",
  "payCoinCode",
  "payCoinAmt",
  "extraTrxNum",
  "pledgeBandwidthNum",
  "activeAccountFee",
  "purchaseTRXFee",
  "purchaseBandwidthFee",
  "purchaseEnergyFee",
  "transferTrxFee",
];
const ORDER_KEYS = [
  "orderId",
  "platformAddr",
  "fromAddress",
  "pledgeAddress",
  "pledgeDay",
  "pledgeHour",
  "pledgeMinute",
  "source",
  "orderType",
  "orderPrice",
  "pledgeNum",
  "pledgeBandwidthNum",
  "pledgeTrxNum",
  "transaction",
  "payCoinCode",
  "payCoinAmt",
  "extraTrxNum",
  "activeAccountFee",
  "purchaseTRXFee",
  "purchaseBandwidthFee",
  "purchaseEnergyFee",
];

type Envelope<T> = { resCode: number; resMsg: string; data: T };
type Payment = {
  txID: string;
  raw_data_hex: string;
  raw_data: {
    ref_block_bytes: string;
    ref_block_hash: string;
    expiration: number;
    timestamp: number;
    fee_limit: number;
    data?: string;
    contract: { parameter: { value: { owner_address: string } } }[];
  };
};
type Order = {
  orderId: string;
  platformAddr: string;
  payCoinAmt: string;
  pledgeNum: number;
  transaction: Payment;
};
type Quote = { payCoinCode: string; payCoinAmt: string; pledgeNum: number; fromAddress: string };
type TradeInfo = { orderStatus?: string; pledgeTxIds?: { pledgeHash: string }[] };
type Included = {
  txID?: string;
  ret?: { contractRet: string }[];
  raw_data?: { contract: { type: string; parameter: { value: Record<string, unknown> } }[] };
};
type IncludedInfo = {
  id?: string;
  blockNumber?: number;
  blockTimeStamp?: number;
  receipt?: { result: string };
  log?: { address: string; topics: string[]; data: string }[];
};
type AccountResource = {
  EnergyLimit?: number;
  EnergyUsed?: number;
  freeNetLimit?: number;
  freeNetUsed?: number;
  TotalEnergyLimit: number;
  TotalEnergyWeight: number;
};
type Accounts = { data: { address: string; balance?: number; trc20: Record<string, string>[] }[] };
type UpstreamCall = { method?: string; url?: string; body: unknown };

type Upstream = { url: string; calls: UpstreamCall[]; close(): Promise<void> };

const HEAD = { number: 70_000_000, timestamp: 1_796_851_308_000 };

// Stands in for TronGrid: a head block, one active account, a resource read, and an echo for
// everything else.
async function startUpstream(): Promise<Upstream> {
  const calls: UpstreamCall[] = [];
  const server = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    calls.push({ method: req.method, url: req.url, body: raw ? JSON.parse(raw) : undefined });
    // Like the Cloudflare-cached TronGrid: a revalidated read is "not modified", with no body.
    if (req.headers["if-modified-since"] || req.headers["if-none-match"]) {
      res.statusCode = 304;
      res.end();
      return;
    }
    const { pathname, searchParams } = new URL(req.url ?? "/", "http://upstream");
    if (pathname === `/v1/accounts/${MALFORMED_ACCOUNT}`) {
      res.end("not json");
      return;
    }
    let payload: unknown = { upstream: true, method: req.method, url: req.url };
    if (pathname === `/v1/accounts/${PAYER}`) {
      payload = {
        data: [
          {
            address: base58ToHex(PAYER),
            balance: 5,
            trc20: [{ [USDC]: "7" }, { [USDT]: "999" }],
          },
        ],
        success: true,
        meta: { at: 1, page_size: 1 },
      };
    } else if (pathname === `/v1/accounts/${UNKNOWN_ACCOUNT}`) {
      payload = { data: [], success: true, meta: { at: 1, page_size: 0 } };
    } else if (pathname === "/wallet/getnowblock") {
      payload = { blockID: "head", block_header: { raw_data: HEAD } };
    } else if (pathname === "/wallet/getaccountresource") {
      const inactive = searchParams.get("address") === base58ToHex(UNKNOWN_ACCOUNT);
      payload = inactive
        ? {}
        : { freeNetLimit: UPSTREAM_FREE_NET, freeNetUsed: 330, EnergyLimit: 999, EnergyUsed: 5 };
    }
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(payload));
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    calls,
    close: () => new Promise(resolve => server.close(() => resolve())),
  };
}

let upstream: Upstream;
let fake: FakeTronify;

beforeEach(async () => {
  upstream = await startUpstream();
  fake = await startFakeTronify({
    port: 0,
    payees: TRONIFY_E2E_PAYEES,
    upstreamTronGrid: upstream.url,
    usdtBalance: 50_000_000n,
    trxBalanceSun: 20_000_000n,
  });
});

afterEach(async () => {
  await fake.close();
  await upstream.close();
});

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`${fake.url}${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return response.json();
};
const post = <T>(path: string, body: unknown) => request<T>("POST", path, body);
const get = <T>(path: string) => request<T>("GET", path);

const quote = () => post<Envelope<Quote>>("/api/tronRent/queryPreorderInfo", ORDER_REQUEST);
const order = () => post<Envelope<Order>>("/api/tronRent/addTronRentRecord", ORDER_REQUEST);
const uploadHash = ({ orderId, transaction }: Order) =>
  post<Envelope<unknown>>("/api/tronRent/uploadHash", {
    orderId,
    fromHash: transaction.txID,
    signedData: { ...transaction, signature: ["00"] },
  });
const tradeInfo = async (orderId: string) =>
  (await post<Envelope<TradeInfo>>("/api/tronRent/tradeInfo", { orderId })).data;
const orderStatus = async ({ orderId }: Order) => (await tradeInfo(orderId)).orderStatus;
const readTransaction = async (txid: string, node = "wallet") => ({
  transaction: await post<Included>(`/trongrid/${node}/gettransactionbyid`, { value: txid }),
  info: await post<IncludedInfo>(`/trongrid/${node}/gettransactioninfobyid`, { value: txid }),
});
const readHead = () => get("/trongrid/wallet/getnowblock");
const energy = () =>
  get<AccountResource>(`/trongrid/wallet/getaccountresource?address=${base58ToHex(PAYER)}`);
const usdtOnChain = async (address: string) => {
  const { constant_result } = await post<{ constant_result: string[] }>(
    "/trongrid/wallet/triggerconstantcontract",
    {
      owner_address: base58ToHex(address),
      contract_address: base58ToHex(USDT),
      function_selector: "balanceOf(address)",
      parameter: base58ToHex(address).slice(2).padStart(64, "0"),
    },
  );
  return BigInt(`0x${constant_result[0]}`);
};
const usdtOf = async (address: string) => {
  const { data } = await get<Accounts>(`/trongrid/v1/accounts/${address}`);
  return data[0].trc20.find(entry => USDT in entry)?.[USDT];
};

// The signed bytes carry exactly these values: the encoder is pinned to a real payment in txA.test.ts.
function assertPayment(
  { transaction }: Order,
  expected: { payee: string; amount: bigint; memo?: string },
) {
  const { raw_data: raw, raw_data_hex: rawDataHex } = transaction;
  const encoded = encodeRentPaymentRawData({
    ownerHex: base58ToHex(PAYER),
    payeeHex: base58ToHex(expected.payee),
    amountBaseUnits: expected.amount,
    refBlockBytes: raw.ref_block_bytes,
    refBlockHash: raw.ref_block_hash,
    expiration: raw.expiration,
    timestamp: raw.timestamp,
    feeLimit: raw.fee_limit,
    memo: expected.memo,
  });
  assert.equal(rawDataHex, encoded);
  assert.equal(transaction.txID, tronTxId(rawDataHex));
}

test("serves Tronify at the bound port and TronGrid under /trongrid", () => {
  assert.match(fake.url, /^http:\/\/127\.0\.0\.1:[1-9]\d*$/);
  assert.equal(fake.tronGridUrl, `${fake.url}/trongrid`);
});

test("quotes the rent in USDT with the keys of a real Tronify quote", async () => {
  const { resCode, data } = await quote();

  assert.equal(resCode, 100);
  assert.deepEqual(Object.keys(data).sort(), [...QUOTE_KEYS].sort());
  assert.equal(data.payCoinCode, "USDT");
  assert.equal(data.payCoinAmt, "3.169455");
  // Like the real quote: the asked energy plus what Tronify's own USDT payment burns.
  assert.equal(data.pledgeNum, 128_685);
  assert.equal(data.fromAddress, PAYER);
});

test("orders a TX-A from the requester to a listed payee for the quoted amount", async () => {
  const before = Date.now();
  const { resCode, data } = await order();

  assert.equal(resCode, 100);
  assert.deepEqual(Object.keys(data).sort(), [...ORDER_KEYS].sort());
  assert.equal(data.platformAddr, TRONIFY_E2E_PAYEES[0]);
  assert.equal(data.payCoinAmt, "3.169455");
  assertPayment(data, { payee: TRONIFY_E2E_PAYEES[0], amount: 3_169_455n });
  const raw = data.transaction.raw_data;
  assert.equal(raw.contract[0].parameter.value.owner_address, base58ToHex(PAYER));
  assert.ok(raw.expiration >= before + 6 * 60_000 && raw.expiration <= Date.now() + 6 * 60_000);
  assert.equal(raw.fee_limit, 100_000_000);
  // A fixed, months-stale block reference: never read from the chain.
  assert.deepEqual([raw.ref_block_bytes, raw.ref_block_hash], ["8ed0", "7280df3dd121c50c"]);
  assert.equal(upstream.calls.length, 0);
});

test("pays the listed payees in turn", async () => {
  const payees: string[] = [];
  for (let i = 0; i < 4; i++) payees.push((await order()).data.platformAddr);

  assert.deepEqual(payees, [...TRONIFY_E2E_PAYEES, TRONIFY_E2E_PAYEES[0]]);
});

test("badPayee pays a valid address outside the payee list", async () => {
  fake.setScenario("badPayee");
  const { data } = await order();

  assert.ok(!TRONIFY_E2E_PAYEES.includes(data.platformAddr));
  assertPayment(data, { payee: data.platformAddr, amount: 3_169_455n });
});

test("priceRose orders at 1.5 times the quote", async () => {
  fake.setScenario("priceRose");

  assert.equal((await quote()).data.payCoinAmt, "3.169455");
  const { data } = await order();
  assert.equal(data.payCoinAmt, "4.754183");
  assertPayment(data, { payee: TRONIFY_E2E_PAYEES[0], amount: 4_754_183n });
});

test("overCap quotes and orders above the 10 USDT rent cap", async () => {
  fake.setScenario("overCap");

  assert.equal((await quote()).data.payCoinAmt, "12");
  const { data } = await order();
  assert.equal(data.payCoinAmt, "12");
  assertPayment(data, { payee: TRONIFY_E2E_PAYEES[0], amount: 12_000_000n });
});

test("memo puts a memo on the TX-A", async () => {
  fake.setScenario("memo");
  const { data } = await order();
  const memo = data.transaction.raw_data.data;

  assert.ok(memo);
  assertPayment(data, {
    payee: TRONIFY_E2E_PAYEES[0],
    amount: 3_169_455n,
    memo: Buffer.from(memo, "hex").toString("utf8"),
  });
});

test("checkEligibility allows the user by default", async () => {
  const { resCode, data } = await post<Envelope<{ blocked: boolean }>>(
    "/api/tronRent/checkEligibility",
    { sourceFlag: "ledger-live" },
  );

  assert.equal(resCode, 100);
  assert.deepEqual(data, { blocked: false });
});

test("quoteError fails the quote", async () => {
  fake.setScenario("quoteError");
  const { resCode, resMsg } = await quote();

  assert.notEqual(resCode, 100);
  assert.ok(resMsg);
});

test("submitFailed refuses the signed payment, which never reaches the chain", async () => {
  fake.setScenario("submitFailed");
  const { data } = await order();

  assert.notEqual((await uploadHash(data)).resCode, 100);

  assert.equal(await orderStatus(data), "wait_deposit_send");
  assert.deepEqual(await readTransaction(data.transaction.txID), { transaction: {}, info: {} });
  assert.equal((await energy()).EnergyLimit, 0);
});

test("happy delivers the energy once the paid order has been polled", async () => {
  const { data } = await order();
  assert.equal(await orderStatus(data), "wait_deposit_send");
  assert.equal((await energy()).EnergyLimit, 0);

  assert.equal((await uploadHash(data)).resCode, 100);
  assert.equal((await energy()).EnergyLimit, 0);
  assert.deepEqual(await tradeInfo(data.orderId), {
    orderId: data.orderId,
    pledgeNum: 128_685,
    salePledgeNum: 0,
    freezePledgeNum: 0,
    orderStatus: "wait_sale",
    pledgeTxIds: [],
  });

  const { EnergyLimit, EnergyUsed } = await energy();
  assert.deepEqual([EnergyLimit, EnergyUsed], [data.pledgeNum, 0]);
  assert.equal(await orderStatus(data), "complete");
});

test("should include a paid rent in the block after TronGrid's head, finalized at once", async () => {
  const { data } = await order();
  const { txID } = data.transaction;
  await readHead();
  assert.deepEqual(await readTransaction(txID), { transaction: {}, info: {} });

  await uploadHash(data);

  for (const node of ["wallet", "walletsolidity"]) {
    const { transaction, info } = await readTransaction(txID, node);
    assert.deepEqual(transaction, { txID, ret: [{ contractRet: "SUCCESS" }] });
    assert.deepEqual(
      [info.id, info.blockNumber, info.blockTimeStamp, info.receipt?.result],
      [txID, HEAD.number + 1, HEAD.timestamp + 3_000, "SUCCESS"],
    );
    // The USDT contract's Transfer event, from the payer to the payee, for the quoted rent.
    assert.deepEqual(info.log, [
      {
        address: base58ToHex(USDT).slice(2),
        topics: [
          "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          base58ToHex(PAYER).slice(2).padStart(64, "0"),
          base58ToHex(data.platformAddr).slice(2).padStart(64, "0"),
        ],
        data: (3_169_455).toString(16).padStart(64, "0"),
      },
    ]);
  }
  assert.ok(!upstream.calls.some(({ url }) => url?.includes("gettransaction")));
});

test("should prove a landed rent with a delegation of the energy it ordered", async () => {
  const { data } = await order();
  await readHead();
  await uploadHash(data);
  await tradeInfo(data.orderId);

  const { pledgeTxIds } = await tradeInfo(data.orderId);
  assert.equal(pledgeTxIds?.length, 1);
  const { transaction, info } = await readTransaction(pledgeTxIds[0].pledgeHash);

  assert.equal(info.blockNumber, HEAD.number + 2);
  const [contract] = transaction.raw_data?.contract ?? [];
  const { receiver_address, resource, balance } = contract.parameter.value;
  assert.deepEqual(
    [contract.type, receiver_address, resource],
    ["DelegateResourceContract", base58ToHex(PAYER), "ENERGY"],
  );
  const { TotalEnergyLimit, TotalEnergyWeight } = await energy();
  const delegated = (Number(balance) / 1_000_000) * (TotalEnergyLimit / TotalEnergyWeight);
  assert.equal(Math.floor(delegated), data.pledgeNum);
});

test("should answer that an order it never placed is unknown", async () => {
  const { resCode } = await post<Envelope<unknown>>("/api/tronRent/tradeInfo", { orderId: "x" });

  assert.equal(resCode, 105);
});

test("should take a paid rent out of the payer's USDT, and date the payer's balances", async () => {
  const { data } = await order();
  await readHead();
  assert.equal(await usdtOnChain(PAYER), 50_000_000n);

  await uploadHash(data);

  assert.equal(await usdtOnChain(PAYER), 46_830_545n);
  assert.equal(await usdtOf(PAYER), "46830545");
  assert.equal(await usdtOf(UNKNOWN_ACCOUNT), "50000000");
  const account = await post<{ balance: number; latest_opration_time: number }>(
    "/trongrid/wallet/getaccount",
    { address: base58ToHex(PAYER) },
  );
  assert.deepEqual([account.balance, account.latest_opration_time], [20_000_000, HEAD.timestamp]);
});

test("should look up a transaction that isn't its own on TronGrid", async () => {
  await readTransaction("ab".repeat(32), "walletsolidity");

  assert.deepEqual(
    upstream.calls.map(({ url }) => url),
    ["/walletsolidity/gettransactionbyid", "/walletsolidity/gettransactioninfobyid"],
  );
});

test("deliveryTimeout keeps the paid order waiting and never delivers", async () => {
  fake.setScenario("deliveryTimeout");
  const { data } = await order();
  await uploadHash(data);

  assert.equal(await orderStatus(data), "wait_sale");
  assert.equal(await orderStatus(data), "wait_sale");
  assert.equal((await energy()).EnergyLimit, 0);
});

test("should deliver a paid order once its rent lands late", async () => {
  fake.setScenario("deliveryTimeout");
  const { data } = await order();
  await uploadHash(data);
  await orderStatus(data);

  fake.landPaidRents();

  assert.equal(await orderStatus(data), "complete");
  assert.equal((await energy()).EnergyLimit, data.pledgeNum);
});

// OkHttp, the Android app's client, revalidates every GET it cached, the fake's own replies too.
test("should answer a revalidated read with the rent that landed since", async () => {
  fake.setScenario("deliveryTimeout");
  const { data } = await order();
  await uploadHash(data);
  fake.landPaidRents();

  const response = await fetch(
    `${fake.url}/trongrid/wallet/getaccountresource?address=${base58ToHex(PAYER)}`,
    { headers: { "if-modified-since": new Date().toUTCString(), "if-none-match": '"stale"' } },
  );

  assert.equal(response.status, 200);
  assert.equal(((await response.json()) as AccountResource).EnergyLimit, data.pledgeNum);
});

test("should leave an unpaid order undelivered when rents land late", async () => {
  fake.setScenario("deliveryTimeout");
  const { data } = await order();

  fake.landPaidRents();

  assert.equal(await orderStatus(data), "wait_deposit_send");
  assert.equal((await energy()).EnergyLimit, 0);
});

test("should list each order with the payee it was given", async () => {
  const { data: first } = await order();
  const { data: second } = await order();

  assert.deepEqual(fake.orders(), [
    { orderId: first.orderId, payee: TRONIFY_E2E_PAYEES[0] },
    { orderId: second.orderId, payee: TRONIFY_E2E_PAYEES[1] },
  ]);
  fake.setScenario("happy");
  assert.deepEqual(fake.orders(), []);
});

test("a new scenario starts with no orders", async () => {
  const { data } = await order();
  await uploadHash(data);
  await orderStatus(data);
  fake.setScenario("happy");

  assert.equal((await energy()).EnergyLimit, 0);
  assert.equal(await orderStatus(data), undefined);
});

test("patches the account's TRX and USDT balances, keeping its other tokens", async () => {
  const { data } = await get<Accounts>(`/trongrid/v1/accounts/${PAYER}`);

  assert.equal(data[0].balance, 20_000_000);
  assert.deepEqual(data[0].trc20, [{ [USDC]: "7" }, { [USDT]: "50000000" }]);
});

test("synthesizes an active account for an address TronGrid has no data for", async () => {
  const { data } = await get<Accounts>(`/trongrid/v1/accounts/${UNKNOWN_ACCOUNT}`);

  assert.deepEqual(data, [
    { address: base58ToHex(UNKNOWN_ACCOUNT), balance: 20_000_000, trc20: [{ [USDT]: "50000000" }] },
  ]);
  // The app reads an account without free bandwidth as empty.
  const { freeNetLimit, EnergyLimit, EnergyUsed } = await get<AccountResource>(
    `/trongrid/wallet/getaccountresource?address=${base58ToHex(UNKNOWN_ACCOUNT)}`,
  );
  assert.deepEqual([freeNetLimit, EnergyLimit, EnergyUsed], [600, 0, 0]);
});

test("should give the full free bandwidth, whatever the account used on chain today", async () => {
  assert.equal((await energy()).freeNetUsed, 0);
});

test("should keep TronGrid's free bandwidth when it reports one", async () => {
  assert.equal((await energy()).freeNetLimit, UPSTREAM_FREE_NET);
});

test("insufficientBalance drops the USDT balance to 1 base unit unless told otherwise", async () => {
  fake.setScenario("insufficientBalance");
  assert.equal(await usdtOf(PAYER), "1");

  fake.setScenario("insufficientBalance", { usdtBalance: 2_000_000 });
  assert.equal(await usdtOf(PAYER), "2000000");
});

test("simulates USDT transfers locally and proxies other contract calls", async () => {
  const call = {
    owner_address: base58ToHex(PAYER),
    function_selector: "transfer(address,uint256)",
    parameter: "00",
  };
  const simulated = await post<{ result: { result: boolean }; energy_used: number }>(
    "/trongrid/wallet/triggerconstantcontract",
    { ...call, contract_address: base58ToHex(USDT) },
  );
  assert.deepEqual([simulated.result.result, simulated.energy_used], [true, 64_285]);
  assert.equal(upstream.calls.length, 0);

  await post("/trongrid/wallet/triggerconstantcontract", {
    ...call,
    contract_address: base58ToHex(USDC),
  });
  assert.equal(upstream.calls[0].url, "/wallet/triggerconstantcontract");
});

test("answers broadcasts locally and never forwards them", async () => {
  const { data } = await order();
  const rawDataHex = data.transaction.raw_data_hex;
  const size = rawDataHex.length / 2; // two-byte varint: 128 <= size < 16384
  const sizeVarint = Buffer.from([(size & 0x7f) | 0x80, size >> 7]).toString("hex");
  const signedHex = `0a${sizeVarint}${rawDataHex}1241${"ab".repeat(65)}`;

  const viaJson = await post<{ result: boolean; txid: string }>(
    "/trongrid/wallet/broadcasttransaction",
    { ...data.transaction, signature: ["ab"] },
  );
  const viaHex = await post<{ result: boolean; txid: string }>("/trongrid/wallet/broadcasthex", {
    transaction: signedHex,
  });

  assert.deepEqual(viaJson, { result: true, code: "SUCCESS", txid: data.transaction.txID });
  assert.deepEqual(viaHex, { result: true, code: "SUCCESS", txid: data.transaction.txID });
  assert.equal(upstream.calls.filter(({ url }) => url?.includes("broadcast")).length, 0);
  assert.deepEqual(
    fake.log().map(({ path }) => path),
    [
      "/api/tronRent/addTronRentRecord",
      "/trongrid/wallet/broadcasttransaction",
      "/trongrid/wallet/broadcasthex",
    ],
  );
});

test("should find a broadcast transaction on chain, in the block after TronGrid's head", async () => {
  const txID = "cd".repeat(32);
  await readHead();
  await post("/trongrid/wallet/broadcasttransaction", { txID, raw_data_hex: "0a02" });

  const { transaction, info } = await readTransaction(txID);

  assert.deepEqual(transaction, {
    txID,
    ret: [{ contractRet: "SUCCESS" }],
    raw_data_hex: "0a02",
  });
  assert.deepEqual([info.blockNumber, info.receipt?.result], [HEAD.number + 1, "SUCCESS"]);
});

test("should redact signatures and signed transactions when it logs a request", async () => {
  const { data } = await order();
  await uploadHash(data);
  await post("/trongrid/wallet/broadcasttransaction", { ...data.transaction, signature: ["ab"] });
  // Answered from the signed hex itself: only the log is redacted.
  const answer = await post<{ result: boolean }>("/trongrid/wallet/broadcasthex", {
    transaction: "0a02abab",
  });
  assert.equal(answer.result, true);

  const [, upload, viaJson, viaHex] = fake.log();
  // Ids, order and amounts stay readable.
  assert.deepEqual(upload.body, {
    orderId: data.orderId,
    fromHash: data.transaction.txID,
    signedData: { ...data.transaction, signature: "[redacted]" },
  });
  assert.deepEqual(viaJson.body, { ...data.transaction, signature: "[redacted]" });
  assert.deepEqual(viaHex.body, { transaction: "[redacted]" });
  assert.deepEqual(await get("/__log"), fake.log());
});

test("should answer 500 when TronGrid's answer to patch is not JSON", async () => {
  const response = await fetch(`${fake.tronGridUrl}/v1/accounts/${MALFORMED_ACCOUNT}`);

  assert.equal(response.status, 500);
  assert.ok(((await response.json()) as { error?: string }).error);
});

test("answers a percent-encoded broadcast locally", async () => {
  const once = await post<{ result: boolean }>("/trongrid/wallet/broadc%61sttransaction", {
    txID: "ab",
  });
  const twice = await post<{ result: boolean }>("/trongrid/wallet/broadc%2561sthex", {
    transaction: `0a02${"ab".repeat(2)}`,
  });

  assert.deepEqual([once.result, twice.result], [true, true]);
  assert.equal(upstream.calls.length, 0);
});

test("refuses a TronGrid path it cannot decode, without proxying it", async () => {
  const response = await fetch(`${fake.tronGridUrl}/wallet/broadc%E0%A4%A`);

  assert.equal(response.status, 400);
  assert.equal(upstream.calls.length, 0);
});

test("proxies other TronGrid calls with their method, path, query and body", async () => {
  const response = await post<{ upstream: boolean }>("/trongrid/wallet/getblock?visible=true", {
    id_or_num: "1",
  });
  await get("/trongrid/v1/accounts/" + PAYER + "/transactions/trc20?limit=1");

  assert.equal(response.upstream, true);
  assert.deepEqual(upstream.calls, [
    { method: "POST", url: "/wallet/getblock?visible=true", body: { id_or_num: "1" } },
    { method: "GET", url: `/v1/accounts/${PAYER}/transactions/trc20?limit=1`, body: undefined },
  ]);
});

test("a new scenario starts with an empty request log", async () => {
  await quote();
  fake.setScenario("happy");

  assert.deepEqual(fake.log(), []);
});

test("switches scenarios and serves the request log over HTTP", async () => {
  await quote();
  await post("/__scenario", { scenario: "quoteError" });
  await quote();

  const log = await get<unknown[]>("/__log");
  assert.deepEqual(log, [
    {
      method: "POST",
      path: "/api/tronRent/queryPreorderInfo",
      body: ORDER_REQUEST,
      scenario: "quoteError",
    },
  ]);
  assert.deepEqual(fake.log(), log);
});

test("should resolve when the rent order reaches the fake while it waits", async () => {
  const waited = expectRentOrderedFromFake(fake, 5_000);
  await get(`/trongrid/v1/accounts/${PAYER}`);
  await order();

  await waited;
});

test("should refuse to sign when no rent order reached the fake", async () => {
  await get(`/trongrid/v1/accounts/${PAYER}`);
  await quote();

  await assert.rejects(expectRentOrderedFromFake(fake, 300), /refusing to sign a TX-A/);
});

test("should refuse to sign when TronGrid calls didn't reach the fake", async () => {
  await order();

  await assert.rejects(expectRentOrderedFromFake(fake, 300), /refusing to sign a TX-A/);
});

test("should keep each broadcast's raw data until the scenario changes", async () => {
  const { data } = await order();
  // The scenario's first order pays the first payee.
  const [payee] = TRONIFY_E2E_PAYEES;
  await post("/trongrid/wallet/broadcasttransaction", { ...data.transaction, signature: ["ab"] });

  assert.deepEqual(fake.broadcasts(), [
    { txid: data.transaction.txID, rawDataHex: data.transaction.raw_data_hex },
  ]);
  await expectUsdtTransferBroadcastToFake({
    fake,
    recipient: payee,
    amount: data.payCoinAmt,
    timeoutMs: 300,
  });
  await assert.rejects(
    expectUsdtTransferBroadcastToFake({ fake, recipient: payee, amount: "1", timeoutMs: 300 }),
    /no broadcast of 1 USDT/,
  );

  fake.setScenario("happy");
  assert.deepEqual(fake.broadcasts(), []);
});

test("answers CORS preflights so a renderer can call it", async () => {
  const response = await fetch(`${fake.url}/api/tronRent/queryPreorderInfo`, {
    method: "OPTIONS",
    headers: {
      origin: "http://localhost",
      "access-control-request-method": "POST",
      "access-control-request-headers": "content-type,x-ledger-client-version",
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.equal(
    response.headers.get("access-control-allow-headers"),
    "content-type,x-ledger-client-version",
  );
  assert.equal(fake.log().length, 0);
});

// TRX mode: a payer whose key the test holds, so the fake can check who signed the payment.
const TRX_PAYER_KEY = new SigningKey(`0x${"42".repeat(32)}`);
const TRX_PAYER_HEX = `41${computeAddress(TRX_PAYER_KEY.publicKey).slice(2).toLowerCase()}`;
const TRX_PAYER = hexToBase58(TRX_PAYER_HEX);
// 134 raw bytes: the fake's 6.578499 TRX takes one varint byte more than mainnet's 1.535 TRX.
const TRX_PAYMENT_BANDWIDTH = 268;
const TRX_ORDER_REQUEST = (({ extraTrxNum: _usdtOnly, ...rest }) => ({
  ...rest,
  fromAddress: TRX_PAYER,
  pledgeAddress: TRX_PAYER,
}))(ORDER_REQUEST);
// Real TRX quotes and orders carry no USDT price and no top-up.
const USDT_ONLY_KEYS = ["payCoinCode", "payCoinAmt", "extraTrxNum", "transferTrxFee"];

type TrxOrder = Order & { pledgeTrxNum: string };

const trxQuote = () =>
  post<Envelope<Record<string, unknown>>>("/api/tronRent/queryPreorderInfo", TRX_ORDER_REQUEST);
const trxOrder = () =>
  post<Envelope<TrxOrder>>("/api/tronRent/addTronRentRecord", TRX_ORDER_REQUEST);

const signHex = (rawDataHex: string, key = TRX_PAYER_KEY) => {
  const { r, s, yParity } = key.sign(`0x${tronTxId(rawDataHex)}`);
  return `${r.slice(2)}${s.slice(2)}0${yParity}`;
};

type SignedUpload = { order: TrxOrder; rawDataHex?: string; key?: SigningKey };

const uploadSigned = ({ order, rawDataHex = order.transaction.raw_data_hex, key }: SignedUpload) =>
  post<Envelope<unknown>>("/api/tronRent/uploadHash", {
    orderId: order.orderId,
    fromHash: tronTxId(rawDataHex),
    signedData: {
      ...order.transaction,
      raw_data_hex: rawDataHex,
      txID: tronTxId(rawDataHex),
      signature: [signHex(rawDataHex, key)],
    },
  });

type PaymentChange = { payeeHex?: string; amount?: bigint; expiration?: number };

const tamperedPayment = (order: TrxOrder, change: PaymentChange) => {
  const { raw_data: raw } = order.transaction;
  return encodeTrxRentPaymentRawData({
    ownerHex: TRX_PAYER_HEX,
    payeeHex: change.payeeHex ?? base58ToHex(order.platformAddr),
    amountBaseUnits: change.amount ?? 6_578_499n,
    refBlockBytes: raw.ref_block_bytes,
    refBlockHash: raw.ref_block_hash,
    expiration: change.expiration ?? raw.expiration,
    timestamp: raw.timestamp,
  });
};

const trxResources = () =>
  get<AccountResource & { freeNetUsed?: number }>(
    `/trongrid/wallet/getaccountresource?address=${TRX_PAYER_HEX}`,
  );
const trxOf = async (address: string) =>
  (await get<Accounts>(`/trongrid/v1/accounts/${address}`)).data[0].balance;

test("should quote a rent in TRX when the request leaves out extraTrxNum", async () => {
  const { data } = await trxQuote();

  assert.equal(data.pledgeTrxNum, FAKE_TRONIFY_TRX_RENT.quoted);
  assert.equal(data.pledgeNum, 64_285);
  assert.deepEqual(
    USDT_ONLY_KEYS.filter(key => key in data),
    [],
  );
  assert.deepEqual(
    Object.keys(data).sort(),
    QUOTE_KEYS.filter(key => !USDT_ONLY_KEYS.includes(key)).sort(),
  );
});

test("should keep quoting in USDT when the request sets extraTrxNum", async () => {
  const { data } = await quote();

  assert.deepEqual([data.payCoinCode, data.pledgeNum], ["USDT", 128_685]);
});

test("should order a TRX rent paid with a plain TRX transfer to a listed payee", async () => {
  const { data } = await trxOrder();
  const { raw_data: raw, raw_data_hex: rawDataHex, txID } = data.transaction;

  assert.deepEqual(
    Object.keys(data).sort(),
    ORDER_KEYS.filter(key => !USDT_ONLY_KEYS.includes(key)).sort(),
  );
  assert.equal(data.pledgeTrxNum, "6.578499");
  assert.equal(data.platformAddr, TRONIFY_E2E_PAYEES[0]);
  assert.deepEqual(decodeTrxTransfer(rawDataHex), {
    payerHex: TRX_PAYER_HEX,
    payeeHex: base58ToHex(TRONIFY_E2E_PAYEES[0]),
    amountBaseUnits: 6_578_499n,
  });
  assert.equal(rawDataHex, tamperedPayment(data, {}));
  assert.equal(txID, tronTxId(rawDataHex));
  assert.equal("fee_limit" in raw, false);
  assert.deepEqual(raw.contract[0], {
    parameter: {
      value: {
        owner_address: TRX_PAYER_HEX,
        to_address: base58ToHex(TRONIFY_E2E_PAYEES[0]),
        amount: 6_578_499,
      },
      type_url: "type.googleapis.com/protocol.TransferContract",
    },
    type: "TransferContract",
  });
});

test("should raise a TRX order's rent under priceRose", async () => {
  fake.setScenario("priceRose");

  assert.equal((await trxOrder()).data.pledgeTrxNum, FAKE_TRONIFY_TRX_RENT.raised);
});

test("should quote a TRX rent above coin-tron's default cap under overCap", async () => {
  fake.setScenario("overCap");

  assert.equal((await trxQuote()).data.pledgeTrxNum, "31");
});

test("should accept a TRX payment signed by the payer", async () => {
  const { data } = await trxOrder();

  assert.equal((await uploadSigned({ order: data })).resCode, 100);
  assert.equal(await orderStatus(data), "wait_sale");
});

test("should refuse a TRX payment to another payee, and keep the order unpaid", async () => {
  const { data } = await trxOrder();
  const rawDataHex = tamperedPayment(data, { payeeHex: base58ToHex(TRONIFY_E2E_PAYEES[1]) });

  const { resCode, resMsg } = await uploadSigned({ order: data, rawDataHex });

  assert.notEqual(resCode, 100);
  assert.match(resMsg, /payee/);
  assert.equal(await orderStatus(data), "wait_deposit_send");
});

test("should refuse a TRX payment of another amount", async () => {
  const { data } = await trxOrder();
  const rawDataHex = tamperedPayment(data, { amount: 6_578_498n });

  const { resCode, resMsg } = await uploadSigned({ order: data, rawDataHex });

  assert.notEqual(resCode, 100);
  assert.match(resMsg, /6578498 sun/);
  assert.equal(await orderStatus(data), "wait_deposit_send");
});

test("should refuse a signed TRX payment that isn't the order's own transaction", async () => {
  const { data } = await trxOrder();
  const rawDataHex = tamperedPayment(data, {
    expiration: data.transaction.raw_data.expiration + 1,
  });

  const { resCode, resMsg } = await uploadSigned({ order: data, rawDataHex });

  assert.notEqual(resCode, 100);
  assert.match(resMsg, /not the order's payment/);
  assert.equal(await orderStatus(data), "wait_deposit_send");
});

test("should refuse a TRX payment signed by another key", async () => {
  const { data } = await trxOrder();
  const stranger = new SigningKey(`0x${"24".repeat(32)}`);

  const { resMsg } = await uploadSigned({ order: data, key: stranger });

  assert.match(resMsg, /not signed by the payer/);
  assert.equal(await orderStatus(data), "wait_deposit_send");
});

test("should refuse a TRX payment uploaded without a valid signature", async () => {
  const { data } = await trxOrder();

  const { resMsg } = await uploadHash(data);

  assert.match(resMsg, /not signed by the payer/);
  assert.equal(await orderStatus(data), "wait_deposit_send");
});

test("should include a TRX payment as a TRX transfer, then deliver in the next block", async () => {
  const { data } = await trxOrder();
  const { txID } = data.transaction;
  await readHead();
  await uploadSigned({ order: data });

  const payment = await readTransaction(txID);
  assert.deepEqual(payment.transaction.raw_data?.contract, data.transaction.raw_data.contract);
  assert.deepEqual(
    [payment.info.blockNumber, payment.info.receipt],
    [HEAD.number + 1, { result: "SUCCESS", net_usage: TRX_PAYMENT_BANDWIDTH }],
  );
  assert.equal((payment.info as { fee?: number }).fee, 0);
  assert.equal(payment.info.log, undefined);
  const firstPoll = await tradeInfo(data.orderId);
  assert.equal(firstPoll.pledgeTxIds?.length, 0);

  const { pledgeTxIds } = await tradeInfo(data.orderId);
  const delegation = await readTransaction(pledgeTxIds?.[0].pledgeHash ?? "");
  assert.equal(delegation.info.blockNumber, HEAD.number + 2);
  assert.equal((await trxResources()).EnergyLimit, 64_285);
});

test("should take a paid TRX rent out of the payer's TRX and free bandwidth, not its USDT", async () => {
  const { data } = await trxOrder();
  assert.equal(await trxOf(TRX_PAYER), 20_000_000);
  assert.equal((await trxResources()).freeNetUsed, 0);

  await uploadSigned({ order: data });

  assert.equal(await trxOf(TRX_PAYER), 20_000_000 - 6_578_499);
  assert.equal(await usdtOf(TRX_PAYER), "50000000");
  assert.equal(await usdtOnChain(TRX_PAYER), 50_000_000n);
  assert.equal((await trxResources()).freeNetUsed, TRX_PAYMENT_BANDWIDTH);
  const account = await post<{ balance: number }>("/trongrid/wallet/getaccount", {
    address: TRX_PAYER_HEX,
  });
  assert.equal(account.balance, 20_000_000 - 6_578_499);
});

test("should lower only the TRX balance when insufficientBalance is given trxBalanceSun", async () => {
  fake.setScenario("insufficientBalance", { usdtBalance: 50_000_000, trxBalanceSun: 1_000_000 });

  assert.equal(await trxOf(TRX_PAYER), 1_000_000);
  assert.equal(await usdtOf(TRX_PAYER), "50000000");
});

test("should keep the TRX balance under insufficientBalance when not given trxBalanceSun", async () => {
  fake.setScenario("insufficientBalance");

  assert.equal(await trxOf(TRX_PAYER), 20_000_000);
});

test("should leave TRX and bandwidth alone when a USDT rent is paid", async () => {
  const { data } = await order();
  await uploadHash(data);

  assert.equal(await trxOf(PAYER), 20_000_000);
  assert.equal((await energy()).freeNetUsed, 0);
});

test("should offer the TRX rent only when the coin-config asks for it", () => {
  const trxPaymentEnabled = (config: ReturnType<typeof fakeTronifyCoinConfig>) =>
    config.config_currency_tron.energyRent.tronify.trxPaymentEnabled;

  assert.equal(trxPaymentEnabled(fakeTronifyCoinConfig()), false);
  assert.equal(trxPaymentEnabled(fakeTronifyCoinConfig({ trxPayment: true })), true);
});

test("should expect Max to keep the USDT rent and its 1% margin, rounded up, off 50 USDT", () => {
  assert.deepEqual(FAKE_TRONIFY_MAX, { rentInTrx: "50", rentInUsdt: "46.79885" });
});

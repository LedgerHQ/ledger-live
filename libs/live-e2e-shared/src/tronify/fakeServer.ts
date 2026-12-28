import { randomUUID } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  USDT_CONTRACT_HEX,
  base58ToHex,
  decodeTrxTransfer,
  encodeRentPaymentRawData,
  encodeTrxRentPaymentRawData,
  signedTxBandwidth,
  hexToBase58,
  isUsdtTransfer,
  recoverSignerHex,
  signedTransactionRawDataHex,
  trc20TransferCallHex,
  tronTxId,
} from "./txA";
import { FAKE_TRONIFY_PORT } from "./constants";

export { FAKE_TRONIFY_PORT };

/** The fake's urls before it starts, so a spec can put them in its coin-config at declaration time.
 * `host` is how the app under test reaches this machine. */
export function fakeTronifyUrls(
  host = "127.0.0.1",
  port = FAKE_TRONIFY_PORT,
): { url: string; tronGridUrl: string } {
  const url = `http://${host}:${port}`;
  return { url, tronGridUrl: `${url}/trongrid` };
}

/** Real Tronify payees that app-tron 0.8.0 lists, so the device names the service on the TX-A. */
export const TRONIFY_E2E_PAYEES = [
  "TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx",
  "TPyiQrP19oaLu5bQcn1UJDuRqvZAJvYqjQ",
  "TWXcJPJhtdVWNiLRU5b4iVL2wJXdiJ3Bmj",
];

/** The id of Tronify's option in the app's fee payment list. */
export const TRONIFY_OPTION_ID = "tronify";
/** The id of Tronify's TRX-paid option in the app's fee payment list. */
export const TRONIFY_TRX_OPTION_ID = "tronify-trx";
/** The id of the regular network fee, paid in TRX, in the same list. */
export const REGULAR_FEE_OPTION_ID = "standard";

/** USDT's unit, to format a rent the way the app formats it. */
export const USDT_UNIT = { name: "USDT", code: "USDT", magnitude: 6 };

/** Whether the app also offers to pay the rent in TRX. */
export type TronifyCoinConfigOptions = { trxPayment?: boolean };

export type FakeTronifyCoinConfigOptions = TronifyCoinConfigOptions & {
  host?: string;
  port?: number;
};

/** The `config_currency_tron` override that points the app's Tron explorer and Tronify at the fake,
 * never at the real services. */
export function fakeTronifyCoinConfig(options: FakeTronifyCoinConfigOptions = {}) {
  const { host, port, ...configOptions } = options;
  return tronifyCoinConfig(fakeTronifyUrls(host, port), configOptions);
}

/** {@link fakeTronifyCoinConfig} for a fake already listening, on whatever port it got. */
export function tronifyCoinConfig(
  { url, tronGridUrl }: Pick<FakeTronify, "url" | "tronGridUrl">,
  { trxPayment = false }: TronifyCoinConfigOptions = {},
) {
  return {
    config_currency_tron: {
      explorer: { url: tronGridUrl },
      energyRent: {
        provider: "tronify",
        tronify: {
          url,
          sourceFlag: "ledger-live",
          paymentAddresses: TRONIFY_E2E_PAYEES,
          trxPaymentEnabled: trxPayment,
        },
      },
    },
  };
}

/** The TronGrid the fake proxies: the env's proxy, else the live env's default. */
export function upstreamTronGrid(): string {
  return process.env.API_TRONGRID_PROXY || "https://tron.coin.ledger.com";
}

/** The Tronify endpoints that quote a rent, place its order and report its payment, as the fake logs them. */
export const RENT_QUOTE_PATH = "/api/tronRent/queryPreorderInfo";
export const RENT_ORDER_PATH = "/api/tronRent/addTronRentRecord";
export const RENT_PAYMENT_UPLOAD_PATH = "/api/tronRent/uploadHash";
const FAKE_POLL_MS = 250;

type PollUntilOptions = { done: () => boolean; timeoutMs: number; failure: string };

async function pollUntil(options: PollUntilOptions): Promise<void> {
  const { done, timeoutMs, failure } = options;
  const deadline = Date.now() + timeoutMs;
  const poll = async (): Promise<void> => {
    if (done()) return;
    if (Date.now() >= deadline) throw new Error(failure);
    await new Promise(resolve => setTimeout(resolve, FAKE_POLL_MS));
    return poll();
  };
  await poll();
}

/**
 * SAFETY: call before signing a TX-A. The specs use real Tronify payees, so only the coin-config
 * override keeps the app off the real Tronify and, once TX-C is broadcast, off the real TronGrid.
 * Waits for the app's rent order and a TronGrid call to reach the fake, and throws if they don't,
 * so a spec whose override stopped applying fails before the device signs.
 */
export async function expectRentOrderedFromFake(
  fake: Pick<FakeTronify, "log">,
  timeoutMs = 30_000,
): Promise<void> {
  const reached = (prefix: string) => fake.log().some(({ path }) => path.startsWith(prefix));
  await pollUntil({
    done: () => reached(RENT_ORDER_PATH) && reached("/trongrid/"),
    timeoutMs,
    failure: `fake Tronify got no rent order and TronGrid call in ${timeoutMs} ms: refusing to sign a TX-A for the real services`,
  });
}

type UsdtTransferOptions = {
  fake: Pick<FakeTronify, "broadcasts">;
  recipient: string | undefined;
  amount: string;
};

type UsdtTransferWaitOptions = UsdtTransferOptions & { timeoutMs?: number };

/** Waits for the app to broadcast a USDT `transfer(recipient, amount)`, which the fake answers and
 * never forwards. `amount` is in USDT, as the specs write it. */
export async function expectUsdtTransferBroadcastToFake(
  options: UsdtTransferWaitOptions,
): Promise<void> {
  const { fake, recipient, amount, timeoutMs = 30_000 } = options;
  await pollUntil({
    done: () => hasUsdtTransferBroadcast({ fake, recipient, amount }),
    timeoutMs,
    failure: `fake TronGrid got no broadcast of ${amount} USDT to ${recipient} in ${timeoutMs} ms`,
  });
}

/** Whether the app broadcast a USDT `transfer(recipient, amount)`. `amount` is in USDT. */
export function hasUsdtTransferBroadcast(options: UsdtTransferOptions): boolean {
  const { fake, recipient, amount } = options;
  if (!recipient) throw new Error("The transaction has no recipient address to look for");
  const toHex = base58ToHex(recipient);
  const baseUnits = parseUsdt(amount);
  return fake
    .broadcasts()
    .some(({ rawDataHex }) => isUsdtTransfer({ rawDataHex, toHex, amountBaseUnits: baseUnits }));
}

const SCENARIOS = [
  "happy",
  "quoteError",
  "deliveryTimeout",
  "submitFailed",
  "priceRose",
  "badPayee",
  "overCap",
  "memo",
  "insufficientBalance",
] as const;

export type FakeTronifyScenario = (typeof SCENARIOS)[number];

export type FakeRequest = {
  method: string;
  path: string;
  body: unknown;
  scenario: FakeTronifyScenario;
};

export type FakeBroadcast = { txid: string; rawDataHex: string };

export type FakeOrder = { orderId: string; payee: string };

export type FakeTronify = {
  /** Tronify base url: coin-tron appends `/api/tronRent/<endpoint>`. */
  url: string;
  /** TronGrid base url, for coin-config's `explorer.url`. */
  tronGridUrl: string;
  /** Starts afresh: drops every order, so no scenario sees energy an earlier one delivered, and the
   * request log. Balance and energy patches apply to every address: an unactivated recipient looks
   * active. */
  setScenario(scenario: FakeTronifyScenario, params?: Record<string, unknown>): void;
  log(): FakeRequest[];
  /** The transactions broadcast since the scenario was set, answered here and never forwarded. */
  broadcasts(): FakeBroadcast[];
  /** The rent orders placed since the scenario was set, oldest first. */
  orders(): FakeOrder[];
  /** Delivers the energy of every paid order, even under `deliveryTimeout`: a rent landing late. */
  landPaidRents(): void;
  close(): Promise<void>;
};

export type FakeTronifyOptions = {
  port?: number;
  payees: string[];
  upstreamTronGrid: string;
  usdtBalance?: bigint;
  trxBalanceSun?: bigint;
};

const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const ONE_USDT = 1_000_000n;
// The real quote of 2026-10-15; overCap sits above coin-tron's 10 USDT default maxRentAmount.
const QUOTED_RENT = 3_169_455n;
const OVER_CAP_RENT = 12n * ONE_USDT;
// priceRose: 1.5 times the quote, rounded up to a base unit.
const raised = (rent: bigint) => (rent * 3n + 1n) / 2n;
// Mainnet's 1.535 TRX for 15,000 energy (December 2026), for the 64,285 a USDT transfer needs.
const QUOTED_TRX_RENT = 6_578_499n;
// Above coin-tron's 30 TRX default maxRentAmountTrx.
const OVER_CAP_TRX_RENT = 31_000_000n;
// In USDT mode Tronify also rents the energy its own payment burns: 64285 asked, 128685 quoted.
const RENT_PAYMENT_ENERGY = 64_400;
const USDT_TRANSFER_ENERGY = 64_285;
// The daily free bandwidth of an active mainnet account.
const FREE_NET_LIMIT = 600;
// What turns staked TRX into energy network-wide, as mainnet had it in December 2026.
const ENERGY_STAKE_TOTALS = { limit: 180_000_000_000n, weight: 18_585_927_287n };
const SUN_PER_TRX = 1_000_000n;
const BLOCK_INTERVAL_MS = 3_000;
// java-tron dates a transaction it builds from its head block, plus this.
const NODE_TRANSACTION_LIFETIME_MS = 60_000;
const TRC20_TRANSFER_TOPIC = "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
// Stale TAPOS (the June 2026 payment's) on purpose: a TX-A signed by a funded seed can't land on chain.
const REF_BLOCK = { bytes: "8ed0", hash: "7280df3dd121c50c" };
const PAYMENT_LIFETIME_MS = 6 * 60_000;
const PAYMENT_FEE_LIMIT = 100_000_000;
const MEMO = "ledger-live e2e";
const BAD_PAYEE = hexToBase58("41" + "e2e0".repeat(10));

type OrderRequest = {
  fromAddress: string;
  pledgeAddress: string;
  pledgeNum: number;
  pledgeDay: string;
  pledgeHour: string;
  pledgeMinute: string;
  /** Left out to rent in TRX. */
  extraTrxNum?: string;
  sourceFlag: string;
};

type PayCoin = "USDT" | "TRX";

// As Tronify does: any extraTrxNum gets a USDT price, only leaving it out gets a TRX one.
const payCoinOf = (body: OrderRequest): PayCoin =>
  body.extraTrxNum === undefined ? "TRX" : "USDT";

type PaymentUpload = {
  orderId: string;
  fromHash?: unknown;
  signedData?: { raw_data_hex?: unknown; signature?: unknown };
};

type Block = { height: number; time: number };

type Order = {
  orderId: string;
  payee: string;
  fromAddress: string;
  pledgeAddress: string;
  pledgeNum: number;
  payCoin: PayCoin;
  /** In base units of `payCoin`. */
  rent: bigint;
  paymentTxId: string;
  /** TRX payments only: charged to the payer's free bandwidth. */
  paymentBandwidth?: number;
  delegationTxId: string;
  /** The block that includes the payment, once it's uploaded. */
  paidIn: Block | null;
  /** `tradeInfo` reads since the payment arrived. */
  statusReads: number;
  /** Delivered by `landPaidRents`, whatever the scenario. */
  landedLate: boolean;
};

type Json = Record<string, unknown>;
type Account = { address: string; balance?: number; trc20?: Record<string, string>[] };

const stringField = (body: Json | undefined, key: string): string => {
  const value = body?.[key];
  return typeof value === "string" ? value : "";
};

const success = (data: unknown) => ({ resCode: 100, resMsg: "Success", data });
const failure = (message: string, resCode = 500) => ({
  resCode,
  resMsg: `fake Tronify: ${message}`,
  data: {},
});

type TrimEndOptions = { text: string; char: string };

const trimEnd = (options: TrimEndOptions): string => {
  const { text, char } = options;
  let end = text.length;
  while (end > 0 && text[end - 1] === char) end--;
  return text.slice(0, end);
};

const parseUsdt = (amount: string): bigint => {
  const [whole, fraction = ""] = amount.split(".");
  return BigInt(whole) * ONE_USDT + BigInt(fraction.padEnd(6, "0").slice(0, 6) || "0");
};

const formatUsdt = (baseUnits: bigint): string => {
  const fraction = trimEnd({ text: (baseUnits % ONE_USDT).toString().padStart(6, "0"), char: "0" });
  return fraction ? `${baseUnits / ONE_USDT}.${fraction}` : `${baseUnits / ONE_USDT}`;
};

const formatTrx = formatUsdt;

/** The rents the fake charges, in USDT, as the device and the app display them. */
export const FAKE_TRONIFY_RENT = {
  quoted: formatUsdt(QUOTED_RENT),
  /** What a `priceRose` order asks for. */
  raised: formatUsdt(raised(QUOTED_RENT)),
};

/** The rents the fake charges an order paid in TRX, in TRX, as the device and the app display them. */
export const FAKE_TRONIFY_TRX_RENT = {
  quoted: formatTrx(QUOTED_TRX_RENT),
  /** What a `priceRose` order asks for. */
  raised: formatTrx(raised(QUOTED_TRX_RENT)),
};

// The USDT balance both apps' sponsored fixtures start the payer with.
const SPEC_USDT_BALANCE = 50n * ONE_USDT;

/** Max on that balance, as the app shows it: all of it while the fee is paid in TRX, by the regular
 * fee or a TRX rent; with the rent paid in USDT, less the quoted rent and the 1% margin the app keeps
 * on it, rounded up. */
export const FAKE_TRONIFY_MAX = {
  feeInTrx: formatUsdt(SPEC_USDT_BALANCE),
  rentInUsdt: formatUsdt(SPEC_USDT_BALANCE - QUOTED_RENT - (QUOTED_RENT + 99n) / 100n),
};

const toHex = (address: string): string =>
  /^41[0-9a-f]{40}$/i.test(address) ? address.toLowerCase() : base58ToHex(address);

/** The TRX a delegation stakes to give `energy`, in sun. */
const delegatedSun = (energy: number): bigint => {
  const { limit, weight } = ENERGY_STAKE_TOTALS;
  return (BigInt(energy) * SUN_PER_TRX * weight + limit - 1n) / limit;
};

const uint256 = (value: bigint): string => value.toString(16).padStart(64, "0");
const addressWord = (hex: string): string => hex.slice(-40).padStart(64, "0");

const isUsdt = (address: unknown): boolean =>
  typeof address === "string" && (address === USDT || address.toLowerCase() === USDT_CONTRACT_HEX);

// The desktop renderer calls cross-origin.
const CORS_HEADERS = { "access-control-allow-origin": "*" };

// Hop-by-hop and length headers belong to each leg, not to the request. A conditional one would
// let TronGrid's "not modified" stand for a reply the fake patched: the Android app's client then
// serves its cached copy, from before a rent landed.
const UNFORWARDED_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-length",
  "accept-encoding",
  "upgrade",
  "expect",
  "if-modified-since",
  "if-none-match",
  "if-match",
  "if-unmodified-since",
  "if-range",
]);

type SendOptions = { res: http.ServerResponse; status: number; payload: unknown };

function send(options: SendOptions): void {
  const { res, status, payload } = options;
  // Before the headers, so a payload that won't serialize still gets the 500 fallback.
  const json = JSON.stringify(payload);
  res.writeHead(status, { ...CORS_HEADERS, "content-type": "application/json" });
  res.end(json);
}

const REDACTED = "[redacted]";

// The log is attached to CI reports, and a signed transfer stays valid on mainnet for minutes:
// signatures and signed transaction hex (broadcasthex's `transaction`) are dropped from it.
function redactSigned(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSigned);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      const signed = key === "signature" || (key === "transaction" && typeof entry === "string");
      return [key, signed ? REDACTED : redactSigned(entry)];
    }),
  );
}

type NodeBlock = { block_header?: { raw_data?: { number?: number; timestamp?: number } } };

// TronGrid's nodes don't all have the same head: an older one must not take the chain back.
function latestBlock(known: Block, answer: NodeBlock): Block {
  const { number: height, timestamp: time } = answer.block_header?.raw_data ?? {};
  return height !== undefined && time !== undefined && height > known.height
    ? { height, time }
    : known;
}

async function readBody(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

// Decoded until stable, so no layering of percent-encoding hides a broadcast. Undefined if malformed.
function decodePath(path: string): string | undefined {
  let decoded = path;
  try {
    for (let previous = ""; previous !== decoded;) {
      previous = decoded;
      decoded = decodeURIComponent(decoded);
    }
  } catch {
    return undefined;
  }
  return decoded;
}

function parseBody(raw: Buffer): unknown {
  if (raw.length === 0) return undefined;
  try {
    return JSON.parse(raw.toString("utf8"));
  } catch {
    return raw.toString("utf8"); // logged as text
  }
}

type ProxyOptions = { req: http.IncomingMessage; pathAndQuery: string; raw: Buffer };

type TronGridOptions = {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  url: URL;
  raw: Buffer;
  body: Json | undefined;
};

/**
 * A fake Tronify, plus a TronGrid proxy that feeds coin-tron what each scenario needs: the payer's
 * balances, its energy before and after the rent, a USDT transfer simulation, and the transactions
 * of the rents and of the app's own broadcasts. These are finalized at once, so no spec waits the
 * minute mainnet takes.
 */
export async function startFakeTronify(opts: FakeTronifyOptions): Promise<FakeTronify> {
  const upstreamTronGrid = trimEnd({ text: opts.upstreamTronGrid, char: "/" });
  const requests: FakeRequest[] = [];
  const broadcasts: (FakeBroadcast & { block: Block })[] = [];
  // TronGrid's head, as the app last read it.
  let head: Block = { height: 0, time: Date.now() };
  let scenario: FakeTronifyScenario = "happy";
  let params: Record<string, unknown> = {};
  let orders: Order[] = [];

  function setScenario(next: FakeTronifyScenario, nextParams: Record<string, unknown> = {}) {
    if (!SCENARIOS.includes(next)) throw new Error(`Unknown fake Tronify scenario: ${next}`);
    scenario = next;
    params = nextParams;
    orders = [];
    requests.length = 0;
    broadcasts.length = 0;
  }

  const quotedRent = () => (scenario === "overCap" ? OVER_CAP_RENT : QUOTED_RENT);
  const orderedRent = () => (scenario === "priceRose" ? raised(quotedRent()) : quotedRent());
  const quotedTrxRent = () => (scenario === "overCap" ? OVER_CAP_TRX_RENT : QUOTED_TRX_RENT);
  const orderedTrxRent = () =>
    scenario === "priceRose" ? raised(quotedTrxRent()) : quotedTrxRent();
  const usdtBalance = () => {
    if (scenario !== "insufficientBalance") return opts.usdtBalance;
    const balance = params.usdtBalance;
    return typeof balance === "number" || typeof balance === "string" || typeof balance === "bigint"
      ? BigInt(balance)
      : 1n;
  };
  // insufficientBalance lowers TRX only when told, so a TRX-short spec can keep its USDT.
  const trxBalance = () => {
    const balance = params.trxBalanceSun;
    if (scenario !== "insufficientBalance") return opts.trxBalanceSun;
    return typeof balance === "number" || typeof balance === "string" || typeof balance === "bigint"
      ? BigInt(balance)
      : opts.trxBalanceSun;
  };

  const nextBlock = (): Block => ({
    height: head.height + 1,
    time: head.time + BLOCK_INTERVAL_MS,
  });

  // Lands after the paid order's first poll, so the app shows its waiting state before the transfer.
  const delivered = (order: Order) =>
    order.paidIn !== null &&
    (order.landedLate || (scenario !== "deliveryTimeout" && order.statusReads > 0));

  function statusOf(order: Order): string {
    if (!order.paidIn) return "wait_deposit_send";
    return delivered(order) ? "complete" : "wait_sale";
  }

  const paidOrdersOf = (hex: string) =>
    orders.filter(order => order.paidIn && toHex(order.fromAddress) === hex);

  type LeftOptions = { hex: string; payCoin: PayCoin; balance: bigint | undefined };

  /** What an address holds once its rents in `payCoin` are paid. The app's own transfers don't change it. */
  function leftAfterRents({ hex, payCoin, balance }: LeftOptions): bigint | undefined {
    if (balance === undefined) return undefined;
    const left = paidOrdersOf(hex)
      .filter(order => order.payCoin === payCoin)
      .reduce((rest, { rent }) => rest - rent, balance);
    return left > 0n ? left : 0n;
  }

  const usdtLeft = (hex: string) =>
    leftAfterRents({ hex, payCoin: "USDT", balance: usdtBalance() });
  const trxLeft = (hex: string) => leftAfterRents({ hex, payCoin: "TRX", balance: trxBalance() });

  const bandwidthUsedByRents = (hex: string) =>
    paidOrdersOf(hex).reduce((sum, order) => sum + (order.paymentBandwidth ?? 0), 0);

  // The fields a quote and an order share.
  const offer = (body: OrderRequest, rent: bigint) => ({
    fromAddress: body.fromAddress,
    pledgeAddress: body.pledgeAddress,
    pledgeDay: body.pledgeDay,
    pledgeHour: body.pledgeHour,
    pledgeMinute: body.pledgeMinute,
    source: body.sourceFlag,
    orderType: "ENERGY",
    orderPrice: 65,
    pledgeNum: Number(body.pledgeNum) + RENT_PAYMENT_ENERGY,
    pledgeTrxNum: "9.434525",
    payCoinCode: "USDT",
    payCoinAmt: formatUsdt(rent),
    extraTrxNum: body.extraTrxNum,
    pledgeBandwidthNum: 0,
    activeAccountFee: "0",
    purchaseTRXFee: "0.359458",
    purchaseBandwidthFee: "0",
    purchaseEnergyFee: "2.809997",
  });

  // A TRX order rents only the energy asked: its payment burns none.
  const trxOffer = (body: OrderRequest, rent: bigint) => {
    const { payCoinCode: _, payCoinAmt: __, extraTrxNum: ___, ...shared } = offer(body, rent);
    return { ...shared, pledgeNum: Number(body.pledgeNum), pledgeTrxNum: formatTrx(rent) };
  };

  const quote = (body: OrderRequest) =>
    payCoinOf(body) === "TRX"
      ? { ...trxOffer(body, quotedTrxRent()), usdtModeAvailable: true }
      : { ...offer(body, quotedRent()), usdtModeAvailable: true, transferTrxFee: 0.27 };

  type PaymentTerms = Pick<Order, "fromAddress" | "payee" | "rent">;

  const trxPaymentContract = ({ fromAddress, payee, rent }: PaymentTerms) => ({
    parameter: {
      value: { owner_address: toHex(fromAddress), to_address: toHex(payee), amount: Number(rent) },
      type_url: "type.googleapis.com/protocol.TransferContract",
    },
    type: "TransferContract",
  });

  function placeTrxOrder(body: OrderRequest) {
    const payee =
      scenario === "badPayee" ? BAD_PAYEE : opts.payees[orders.length % opts.payees.length];
    const rent = orderedTrxRent();
    const ownerHex = toHex(body.fromAddress);
    const timestamp = Date.now();
    const expiration = timestamp + PAYMENT_LIFETIME_MS;
    const memo = scenario === "memo" ? MEMO : undefined;
    const rawDataHex = encodeTrxRentPaymentRawData({
      ownerHex,
      payeeHex: toHex(payee),
      amountBaseUnits: rent,
      refBlockBytes: REF_BLOCK.bytes,
      refBlockHash: REF_BLOCK.hash,
      expiration,
      timestamp,
      memo,
    });
    const terms = trxOffer(body, rent);
    const orderId = randomUUID().replaceAll("-", "_");
    const paymentTxId = tronTxId(rawDataHex);
    orders.push({
      orderId,
      payee,
      fromAddress: body.fromAddress,
      pledgeAddress: body.pledgeAddress,
      pledgeNum: terms.pledgeNum,
      payCoin: "TRX",
      rent,
      paymentTxId,
      paymentBandwidth: signedTxBandwidth(rawDataHex),
      delegationTxId: tronTxId(Buffer.from(orderId, "utf8").toString("hex")),
      paidIn: null,
      statusReads: 0,
      landedLate: false,
    });
    return {
      orderId,
      platformAddr: payee,
      ...terms,
      transaction: {
        raw_data: {
          ref_block_bytes: REF_BLOCK.bytes,
          ref_block_hash: REF_BLOCK.hash,
          expiration,
          ...(memo ? { data: Buffer.from(memo, "utf8").toString("hex") } : {}),
          contract: [trxPaymentContract({ fromAddress: body.fromAddress, payee, rent })],
          timestamp,
        },
        raw_data_hex: rawDataHex,
        txID: paymentTxId,
        visible: false,
      },
    };
  }

  function placeOrder(body: OrderRequest) {
    if (payCoinOf(body) === "TRX") return placeTrxOrder(body);
    // Real orders pay the listed payees in turn.
    const payee =
      scenario === "badPayee" ? BAD_PAYEE : opts.payees[orders.length % opts.payees.length];
    const rent = orderedRent();
    const ownerHex = toHex(body.fromAddress);
    const timestamp = Date.now();
    const expiration = timestamp + PAYMENT_LIFETIME_MS;
    const memo = scenario === "memo" ? MEMO : undefined;
    const rawDataHex = encodeRentPaymentRawData({
      ownerHex,
      payeeHex: toHex(payee),
      amountBaseUnits: rent,
      refBlockBytes: REF_BLOCK.bytes,
      refBlockHash: REF_BLOCK.hash,
      expiration,
      timestamp,
      feeLimit: PAYMENT_FEE_LIMIT,
      memo,
    });
    const terms = offer(body, rent);
    const orderId = randomUUID().replaceAll("-", "_");
    const paymentTxId = tronTxId(rawDataHex);
    const order: Order = {
      orderId,
      payee,
      fromAddress: body.fromAddress,
      pledgeAddress: body.pledgeAddress,
      pledgeNum: terms.pledgeNum,
      payCoin: "USDT",
      rent,
      paymentTxId,
      delegationTxId: tronTxId(Buffer.from(orderId, "utf8").toString("hex")),
      paidIn: null,
      statusReads: 0,
      landedLate: false,
    };
    orders.push(order);
    return {
      orderId,
      platformAddr: payee,
      ...terms,
      transaction: {
        raw_data: {
          ref_block_bytes: REF_BLOCK.bytes,
          ref_block_hash: REF_BLOCK.hash,
          expiration,
          ...(memo ? { data: Buffer.from(memo, "utf8").toString("hex") } : {}),
          contract: [
            {
              parameter: {
                value: {
                  owner_address: ownerHex,
                  contract_address: USDT_CONTRACT_HEX,
                  data: trc20TransferCallHex(toHex(payee), rent),
                },
                type_url: "type.googleapis.com/protocol.TriggerSmartContract",
              },
              type: "TriggerSmartContract",
            },
          ],
          timestamp,
          fee_limit: PAYMENT_FEE_LIMIT,
        },
        raw_data_hex: rawDataHex,
        txID: paymentTxId,
        visible: false,
      },
    };
  }

  // What Tronify would refuse to broadcast: a payment other than the order's, or not the payer's.
  function trxUploadRefusal(order: Order, upload: PaymentUpload): string | undefined {
    const rawDataHex = upload.signedData?.raw_data_hex;
    const transfer = typeof rawDataHex === "string" ? decodeTrxTransfer(rawDataHex) : undefined;
    if (typeof rawDataHex !== "string" || !transfer) return "the upload holds no TRX transfer";
    if (transfer.payeeHex !== toHex(order.payee)) {
      return `the payment goes to ${transfer.payeeHex}, not to the order's payee ${toHex(order.payee)}`;
    }
    if (transfer.amountBaseUnits !== order.rent) {
      return `the payment moves ${transfer.amountBaseUnits} sun, not the order's ${order.rent}`;
    }
    if (tronTxId(rawDataHex) !== order.paymentTxId) return "the upload is not the order's payment";
    if (upload.fromHash !== tronTxId(rawDataHex)) return "fromHash is not the payment's txID";
    const signatures = upload.signedData?.signature;
    const [signature] = Array.isArray(signatures) ? signatures : [];
    const signer =
      typeof signature === "string" ? recoverSignerHex(rawDataHex, signature) : undefined;
    if (signer !== toHex(order.fromAddress)) return "the payment is not signed by the payer";
    return undefined;
  }

  function uploadHash(upload: PaymentUpload) {
    const { orderId } = upload;
    const order = orders.find(entry => entry.orderId === orderId);
    if (!order) return failure(`unknown order ${orderId}`);
    if (scenario === "submitFailed") return failure("payment upload rejected");
    const refusal = order.payCoin === "TRX" ? trxUploadRefusal(order, upload) : undefined;
    if (refusal) return failure(refusal);
    order.paidIn ??= nextBlock();
    return success({});
  }

  function tradeInfo({ orderId }: Json) {
    const order = orders.find(entry => entry.orderId === orderId);
    if (!order) return failure(`unknown order ${String(orderId)}`, 105);
    const landed = delivered(order);
    const sold = landed ? order.pledgeNum : 0;
    const info = {
      orderId: order.orderId,
      pledgeNum: order.pledgeNum,
      salePledgeNum: sold,
      freezePledgeNum: sold,
      orderStatus: statusOf(order),
      pledgeTxIds: landed ? [{ pledgeHash: order.delegationTxId }] : [],
    };
    if (order.paidIn) order.statusReads++;
    return success(info);
  }

  type IncludedOptions = { txid: string; block: Block; transaction?: Json; info?: Json };

  const included = ({ txid, block, transaction, info }: IncludedOptions) => ({
    transaction: { txID: txid, ret: [{ contractRet: "SUCCESS" }], ...transaction },
    info: {
      id: txid,
      blockNumber: block.height,
      blockTimeStamp: block.time,
      receipt: { result: "SUCCESS" },
      ...info,
    },
  });

  const paymentOf = (order: Order, block: Block) =>
    included({
      txid: order.paymentTxId,
      block,
      info: {
        log: [
          {
            address: USDT_CONTRACT_HEX.slice(2),
            topics: [
              TRC20_TRANSFER_TOPIC,
              addressWord(toHex(order.fromAddress)),
              addressWord(toHex(order.payee)),
            ],
            data: uint256(order.rent),
          },
        ],
      },
    });

  // Paid from the free bandwidth, so it burns no TRX.
  const trxPaymentOf = (order: Order, block: Block) =>
    included({
      txid: order.paymentTxId,
      block,
      transaction: {
        raw_data: { contract: [trxPaymentContract(order)] },
      },
      info: {
        fee: 0,
        receipt: { result: "SUCCESS", net_usage: order.paymentBandwidth },
      },
    });

  const delegationOf = (order: Order, paidIn: Block) =>
    included({
      txid: order.delegationTxId,
      block: { height: paidIn.height + 1, time: paidIn.time + BLOCK_INTERVAL_MS },
      transaction: {
        raw_data: {
          contract: [
            {
              type: "DelegateResourceContract",
              parameter: {
                value: {
                  owner_address: toHex(order.payee),
                  receiver_address: toHex(order.pledgeAddress),
                  resource: "ENERGY",
                  balance: Number(delegatedSun(order.pledgeNum)),
                },
                type_url: "type.googleapis.com/protocol.DelegateResourceContract",
              },
            },
          ],
        },
      },
    });

  const NOT_FOUND = { transaction: {}, info: {} };

  /** A transaction of a rent or of the app, or undefined when TronGrid is the one to ask. */
  function findTransaction(txid: string): { transaction: Json; info: Json } | undefined {
    const paid = orders.find(order => order.paymentTxId === txid);
    if (paid?.paidIn) {
      return paid.payCoin === "TRX"
        ? trxPaymentOf(paid, paid.paidIn)
        : paymentOf(paid, paid.paidIn);
    }
    if (paid) return NOT_FOUND;
    const rented = orders.find(order => order.delegationTxId === txid);
    if (rented) {
      return rented.paidIn && delivered(rented) ? delegationOf(rented, rented.paidIn) : NOT_FOUND;
    }
    const sent = broadcasts.find(broadcast => broadcast.txid === txid);
    return sent && included({ ...sent, transaction: { raw_data_hex: sent.rawDataHex } });
  }

  function tronify(endpoint: string, body: unknown) {
    switch (endpoint) {
      case "checkEligibility":
        return success({ blocked: false });
      case "queryPreorderInfo":
        return scenario === "quoteError"
          ? failure("no energy for sale")
          : success(quote(body as OrderRequest));
      case "addTronRentRecord":
        return success(placeOrder(body as OrderRequest));
      case "uploadHash":
        return uploadHash(body as PaymentUpload);
      case "tradeInfo":
        return tradeInfo(body as Json);
      default:
        return undefined;
    }
  }

  function patchAccount(address: string, upstream: { data?: Account[] }) {
    const usdt = usdtLeft(toHex(address));
    const trx = trxLeft(toHex(address));
    if (usdt === undefined && trx === undefined) return upstream;
    // An address TronGrid has no data for is inactive: give it a minimal active account.
    const [account = { address: toHex(address), trc20: [] }, ...others] = upstream.data ?? [];
    const patched: Account = { ...account };
    if (trx !== undefined) patched.balance = Number(trx);
    if (usdt !== undefined) {
      patched.trc20 = [
        ...(account.trc20 ?? []).filter(entry => !(USDT in entry)),
        { [USDT]: usdt.toString() },
      ];
    }
    return { ...upstream, data: [patched, ...others] };
  }

  /** The node's own view of an account, with the time of the block before its last transaction. */
  function patchNodeAccount(address: string, upstream: Json) {
    const trx = trxLeft(toHex(address));
    const paidIn = paidOrdersOf(toHex(address)).at(-1)?.paidIn;
    return {
      ...upstream,
      ...(trx === undefined ? {} : { balance: Number(trx) }),
      ...(paidIn ? { latest_opration_time: paidIn.time - BLOCK_INTERVAL_MS } : {}),
    };
  }

  // Zero energy until a rent lands, so coin-tron always offers the rent.
  function patchEnergy(address: string, upstream: Json) {
    const hex = toHex(address);
    const rented = orders
      .filter(order => delivered(order) && toHex(order.pledgeAddress) === hex)
      .reduce((total, order) => total + order.pledgeNum, 0);
    // An inactive address has no free bandwidth, which the app reads as an empty account. Give it
    // what every active account gets, to match the account patchAccount synthesizes.
    const activated = usdtBalance() !== undefined || opts.trxBalanceSun !== undefined;
    const freeNet =
      activated && upstream.freeNetLimit === undefined ? { freeNetLimit: FREE_NET_LIMIT } : {};
    // The test account also sends real transfers, so its free bandwidth left varies by run: it
    // starts full, less what the TRX rent payments used.
    return {
      ...upstream,
      ...freeNet,
      freeNetUsed: bandwidthUsedByRents(hex),
      EnergyLimit: rented,
      EnergyUsed: 0,
      TotalEnergyLimit: Number(ENERGY_STAKE_TOTALS.limit),
      TotalEnergyWeight: Number(ENERGY_STAKE_TOTALS.weight),
    };
  }

  async function proxy(options: ProxyOptions) {
    const { req, pathAndQuery, raw } = options;
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined && !UNFORWARDED_HEADERS.has(name)) {
        headers.set(name, Array.isArray(value) ? value.join(", ") : value);
      }
    }
    const response = await fetch(`${upstreamTronGrid}${pathAndQuery}`, {
      method: req.method,
      headers,
      body: raw.length > 0 ? new Uint8Array(raw) : undefined,
    });
    return {
      status: response.status,
      contentType: response.headers.get("content-type") ?? "application/json",
      body: Buffer.from(await response.arrayBuffer()),
    };
  }

  /** Takes a broadcast without forwarding it. */
  function acceptBroadcast(path: string, body: Json | undefined) {
    const viaHex = path.endsWith("/broadcasthex");
    const rawDataHex = viaHex
      ? signedTransactionRawDataHex(String(body?.transaction))
      : stringField(body, "raw_data_hex");
    const txid = viaHex ? tronTxId(rawDataHex) : String(body?.txID);
    broadcasts.push({ txid, rawDataHex, block: nextBlock() });
    return { result: true, code: "SUCCESS", txid };
  }

  function callUsdt(body: Json | undefined) {
    // TronGrid would revert the simulation for the empty test account.
    if (body?.function_selector === "transfer(address,uint256)") {
      return {
        result: { result: true },
        energy_used: USDT_TRANSFER_ENERGY,
        constant_result: ["1".padStart(64, "0")],
      };
    }
    if (body?.function_selector !== "balanceOf(address)") return undefined;
    const balance = usdtLeft(`41${stringField(body, "parameter").slice(-40)}`);
    if (balance === undefined) return undefined;
    return {
      result: { result: true },
      constant_result: [uint256(balance)],
      transaction: {
        ret: [{}],
        raw_data: { expiration: Date.now() + NODE_TRANSACTION_LIFETIME_MS },
      },
    };
  }

  /** What the fake knows better than TronGrid, or undefined when TronGrid is the one to ask. */
  function answerForTronGrid(path: string, body: Json | undefined): unknown {
    // SAFETY: a broadcast is answered here and never forwarded — the specs sign with funded seeds.
    if (/broadcast/i.test(path)) return acceptBroadcast(path, body);
    if (path === "/wallet/triggerconstantcontract" && isUsdt(body?.contract_address)) {
      return callUsdt(body);
    }
    const lookup = /^\/wallet(?:solidity)?\/gettransaction(info)?byid$/.exec(path);
    const found = lookup && findTransaction(stringField(body, "value"));
    return lookup?.[1] ? found?.info : found?.transaction;
  }

  /** TronGrid's reply with the test's balances and rents in it, or undefined to pass it through. */
  function patchReply({ url, body }: TronGridOptions, path: string, reply: Buffer): unknown {
    const parse = () => JSON.parse(reply.toString("utf8"));
    const account = /^\/v1\/accounts\/([^/]+)$/.exec(path)?.[1];
    if (account) return patchAccount(account, parse());
    switch (path) {
      case "/wallet/getnowblock":
        head = latestBlock(head, parse());
        return undefined;
      case "/wallet/getaccount":
        return patchNodeAccount(stringField(body, "address"), parse());
      case "/wallet/getaccountresource":
        return patchEnergy(url.searchParams.get("address") ?? String(body?.address), parse());
      default:
        return undefined;
    }
  }

  async function tronGrid(options: TronGridOptions) {
    const { req, res, url, raw, body } = options;
    const rawPath = url.pathname.slice("/trongrid".length);
    const path = decodePath(rawPath);
    // A path that won't decode can't be ruled out as a broadcast, so it is refused.
    if (path === undefined) {
      return send({ res, status: 400, payload: { error: `fake Tronify: bad path ${rawPath}` } });
    }
    const answer = answerForTronGrid(path, body);
    if (answer) return send({ res, status: 200, payload: answer });

    const upstream = await proxy({ req, pathAndQuery: rawPath + url.search, raw });
    const patched = upstream.status === 200 ? patchReply(options, path, upstream.body) : undefined;
    if (patched) return send({ res, status: 200, payload: patched });
    res.writeHead(upstream.status, { ...CORS_HEADERS, "content-type": upstream.contentType });
    res.end(upstream.body);
  }

  async function handle(req: http.IncomingMessage, res: http.ServerResponse) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        ...CORS_HEADERS,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
      });
      res.end();
      return;
    }
    const url = new URL(req.url ?? "/", "http://localhost");
    const raw = await readBody(req);
    const body = parseBody(raw);

    if (url.pathname === "/__log") return send({ res, status: 200, payload: requests });
    if (url.pathname === "/__scenario") {
      const { scenario: next, params: nextParams } = body as {
        scenario: FakeTronifyScenario;
        params?: Record<string, unknown>;
      };
      setScenario(next, nextParams);
      return send({ res, status: 200, payload: { scenario } });
    }

    requests.push({
      method: req.method ?? "GET",
      path: req.url ?? "/",
      body: redactSigned(body),
      scenario,
    });
    if (url.pathname.startsWith("/api/tronRent/")) {
      const response = tronify(url.pathname.slice("/api/tronRent/".length), body);
      return send({
        res,
        status: response ? 200 : 404,
        payload: response ?? failure("unknown endpoint"),
      });
    }
    if (url.pathname.startsWith("/trongrid/")) {
      return tronGrid({ req, res, url, raw, body: body as Json | undefined });
    }
    send({
      res,
      status: 404,
      payload: { error: `fake Tronify has no route for ${req.method} ${url.pathname}` },
    });
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((error: unknown) => {
      // Too late for a status: cut the connection so the client sees a failure, not a partial body.
      if (res.headersSent) {
        res.destroy();
        return;
      }
      send({
        res,
        status: 500,
        payload: { error: error instanceof Error ? error.message : String(error) },
      });
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(opts.port ?? FAKE_TRONIFY_PORT, "127.0.0.1", () => resolve());
  });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    url,
    tronGridUrl: `${url}/trongrid`,
    setScenario,
    log: () => [...requests],
    broadcasts: () => broadcasts.map(({ txid, rawDataHex }) => ({ txid, rawDataHex })),
    orders: () => orders.map(({ orderId, payee }) => ({ orderId, payee })),
    landPaidRents: () => {
      for (const order of orders) if (order.paidIn) order.landedLate = true;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}

import BigNumber from "bignumber.js";
import {
  encodeOperationId,
  encodeSubOperationId,
  OPERATION_TYPE_OUT_FAMILY,
} from "@ledgerhq/ledger-wallet-framework/operation";
import type { Operation, OperationType } from "@ledgerhq/types-live";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { type FeesPayerRule, isOperationType, isStringArray, readFamilyExtra } from "../../utils";
import type { AccountRawAssignHooks } from "../../types";
import { paginateOperations } from "../../paginateOperations";
import { A4NonNativeFeeError, toA4HttpError } from "./errors";
import { logA4 } from "../log";
import { clearA4RegistrationCache, ensureA4Registered } from "./registration";
import { COIN_FRAMEWORK_OPERATIONS_EVENT } from "./types";
import type { A4OperationView } from "./types";
import { findCoinFrameworkOperations } from "./coinFrameworkOperations";
import { fromCoinFrameworkOperations } from "./fromCoinFrameworkOperations";
import { normalizeAccountKey } from "./utils";
import type { A4Client } from "./index";

export function parseA4Asset(assetPath: string, owner: string): AssetInfo {
  if (assetPath === "native") {
    return { type: "native" };
  }

  const [type, second, third] = assetPath.split(".");

  if (type === "token" && second && third) {
    return { type: second, assetReference: third, assetOwner: owner };
  }

  if (second) {
    return { type, assetReference: second, assetOwner: owner };
  }

  return { type };
}

const NFT_ASSET_TYPES: ReadonlySet<string> = new Set(["erc721", "erc1155"]);

function isNftAsset(assetPath: string): boolean {
  return NFT_ASSET_TYPES.has(assetPath.split(".")[0]);
}

function deriveType(delta: BigNumber, ledgerOpType: string | undefined): OperationType {
  if (ledgerOpType !== undefined && isOperationType(ledgerOpType)) {
    return ledgerOpType;
  }
  if (delta.isGreaterThan(0)) {
    return "IN";
  }
  if (delta.isLessThan(0)) {
    return "OUT";
  }
  return "NONE";
}

function parseStake(raw: unknown): { address: string; amount: BigNumber } | undefined {
  if (typeof raw !== "object" || raw === null) {
    return undefined;
  }
  const address = "address" in raw && typeof raw.address === "string" ? raw.address : "";
  const rawAmount =
    "amount" in raw &&
    (typeof raw.amount === "number" ||
      typeof raw.amount === "bigint" ||
      typeof raw.amount === "string")
      ? String(raw.amount)
      : "0";
  const amount = new BigNumber(rawAmount);
  return { address, amount: amount.isNaN() ? new BigNumber(0) : amount };
}

function parseAssetRefExtra(
  assetPath: string | undefined,
  address: string,
): { assetReference?: string; assetOwner?: string } {
  if (assetPath === undefined || assetPath === "native") {
    return {};
  }
  const asset = parseA4Asset(assetPath, address);
  return "assetReference" in asset
    ? { assetReference: asset.assetReference, assetOwner: asset.assetOwner }
    : {};
}

function buildExtra(
  details: Record<string, unknown> | undefined,
  feePayer: string | undefined,
  assetPath: string | undefined,
  address: string,
) {
  const extra: {
    assetReference?: string;
    assetOwner?: string;
    assetAmount?: string;
    assetSenders?: string[];
    assetRecipients?: string[];
    parentSenders?: string[];
    parentRecipients?: string[];
    ledgerOpType?: string;
    memo?: string;
    internal?: boolean;
    feePayer?: string;
    stake?: { address: string; amount: BigNumber };
    familyExtra?: Record<string, unknown>;
  } = {};

  if (typeof details?.ledgerOpType === "string") {
    extra.ledgerOpType = details.ledgerOpType;
  }
  if (typeof details?.assetAmount === "string") {
    extra.assetAmount = details.assetAmount;
  }
  if (isStringArray(details?.assetSenders)) {
    extra.assetSenders = details?.assetSenders;
  }
  if (isStringArray(details?.assetRecipients)) {
    extra.assetRecipients = details?.assetRecipients;
  }
  if (isStringArray(details?.parentSenders)) {
    extra.parentSenders = details?.parentSenders;
  }
  if (isStringArray(details?.parentRecipients)) {
    extra.parentRecipients = details?.parentRecipients;
  }
  if (typeof details?.memo === "string") {
    extra.memo = details.memo;
  }
  if (details?.internal === true) {
    extra.internal = true;
  }
  if (typeof feePayer === "string") {
    extra.feePayer = feePayer;
  }

  const stake = parseStake(details?.stake);
  if (stake) {
    extra.stake = stake;
  }

  const familyExtra = readFamilyExtra(details);
  if (familyExtra) {
    extra.familyExtra = familyExtra;
  }

  Object.assign(extra, parseAssetRefExtra(assetPath, address));

  return extra;
}

type MakeOp = (type: OperationType, value: BigNumber, assetPath?: string) => Operation;

/** A transaction that moves no funds of the account, but still charged it a fee (or refunded one). */
function feeOnlyOperations(
  parts: NonNullable<A4OperationView["parts"]>,
  address: string,
  makeOp: MakeOp,
): Operation[] {
  const accountKey = normalizeAccountKey(address);
  const net = parts.reduce(
    (sum, part) =>
      part.type === "fee" &&
      part.asset === "native" &&
      normalizeAccountKey(part.address) === accountKey
        ? sum.plus(part.amount)
        : sum,
    new BigNumber(0),
  );
  return net.isNaN() || net.isZero() ? [] : [makeOp("FEES", net.negated())];
}

function buildOpsFromParts(
  parts: NonNullable<A4OperationView["parts"]>,
  address: string,
  ledgerOpType: string | undefined,
  bnFees: BigNumber,
  failed: boolean,
  makeOp: MakeOp,
): Operation[] {
  const results: Operation[] = [];
  const accountKey = normalizeAccountKey(address);
  for (const part of parts) {
    if (
      normalizeAccountKey(part.address) !== accountKey ||
      part.type === "event" ||
      part.type === "fee" ||
      isNftAsset(part.asset)
    ) {
      continue;
    }
    const delta = new BigNumber(part.amount);
    const type = deriveType(delta, ledgerOpType);
    if (failed && type === "IN") {
      continue;
    }
    let value: BigNumber;
    if (failed) {
      value = bnFees;
    } else if (part.asset === "native" && delta.isNegative()) {
      value = delta.abs().plus(bnFees);
    } else if (part.asset === "native" && OPERATION_TYPE_OUT_FAMILY.includes(type)) {
      // an outgoing-like operation that credited the account, e.g. a contract call paying back
      // more than its fee: a negative value, which Live negates into a credit
      value = bnFees.minus(delta);
    } else {
      value = delta.abs();
    }
    results.push(makeOp(type, value, part.type === "transfer" ? part.asset : undefined));
  }
  return results.length > 0 ? results : feeOnlyOperations(parts, address, makeOp);
}

function buildOpsFromAssets(
  assets: Record<string, string>,
  ledgerOpType: string | undefined,
  bnFees: BigNumber,
  failed: boolean,
  makeOp: MakeOp,
): Operation[] {
  const results: Operation[] = [];
  for (const [assetPath, deltaStr] of Object.entries(assets)) {
    if (isNftAsset(assetPath)) {
      continue;
    }
    const delta = new BigNumber(deltaStr);
    const type = deriveType(delta, ledgerOpType);
    if (failed && type === "IN") {
      continue;
    }
    const value = failed ? bnFees : delta.abs();
    results.push(makeOp(type, value, assetPath));
  }
  return results;
}

export type A4OperationSourceCounts = {
  event: number;
  eventEmpty: number;
  parts: number;
  pending: number;
  ignored: number;
};

const newSourceCounts = (): A4OperationSourceCounts => ({
  event: 0,
  eventEmpty: 0,
  parts: 0,
  pending: 0,
  ignored: 0,
});

export type A4EventContext = {
  chain: string;
  reviveFamilyExtra?: AccountRawAssignHooks["fromOperationExtraRaw"];
  feesPayerRule?: FeesPayerRule;
  counts: A4OperationSourceCounts;
};

export function hasCoinFrameworkOperationsEvent(a4Op: A4OperationView, address?: string): boolean {
  const accountKey = address === undefined ? undefined : normalizeAccountKey(address);
  return (
    a4Op.parts?.some(
      part =>
        part.type === "event" &&
        part.eventPath === COIN_FRAMEWORK_OPERATIONS_EVENT &&
        (accountKey === undefined || normalizeAccountKey(part.address) === accountKey),
    ) ?? false
  );
}

export function adaptA4OperationToLiveOperation(
  accountId: string,
  address: string,
  a4Op: A4OperationView,
  eventContext?: A4EventContext,
): Operation[] {
  if (eventContext) {
    const coinFrameworkOperations = findCoinFrameworkOperations(a4Op, address, eventContext.chain);
    if (coinFrameworkOperations) {
      if (coinFrameworkOperations.length === 0) {
        eventContext.counts.eventEmpty++;
      } else {
        eventContext.counts.event++;
      }
      return fromCoinFrameworkOperations(
        accountId,
        a4Op,
        coinFrameworkOperations,
        eventContext.reviveFamilyExtra,
        eventContext.feesPayerRule,
      );
    }
    if (hasCoinFrameworkOperationsEvent(a4Op, address)) {
      eventContext.counts.ignored++;
    } else if (a4Op.parts?.length) {
      eventContext.counts.parts++;
    } else {
      eventContext.counts.pending++;
    }
  }
  // Checked first: an NFT transaction still pays its fee
  if (a4Op.feeAsset && a4Op.feeAsset !== "native") {
    throw new A4NonNativeFeeError(
      `A4 transaction ${a4Op.tx.hash} pays its fee in ${a4Op.feeAsset}`,
    );
  }

  const details = a4Op.tx.details;
  const ledgerOpType = typeof details?.ledgerOpType === "string" ? details.ledgerOpType : undefined;

  const bnFees = new BigNumber(a4Op.fees);
  const blockHash = a4Op.block?.hash ?? null;
  const blockHeight = a4Op.block?.height ?? null;
  const date = a4Op.block?.time ? new Date(a4Op.block.time) : new Date(0);
  const seq = details?.sequence;
  const txSeq =
    typeof seq === "number" || typeof seq === "bigint" || typeof seq === "string"
      ? new BigNumber(String(seq))
      : undefined;

  const parentSenders = isStringArray(details?.parentSenders) ? details?.parentSenders : undefined;
  const parentRecipients = isStringArray(details?.parentRecipients)
    ? details?.parentRecipients
    : undefined;
  const senders = parentSenders ?? a4Op.senders ?? [];
  const recipients = parentRecipients ?? a4Op.recipients ?? [];

  const idCount = new Map<string, number>();
  const makeId = (type: OperationType, assetPath: string | undefined): string => {
    const key = assetPath === undefined || assetPath === "native" ? type : `${type}:${assetPath}`;
    const n = idCount.get(key.toLowerCase()) ?? 0;
    idCount.set(key.toLowerCase(), n + 1);
    return n === 0
      ? encodeOperationId(accountId, a4Op.tx.hash, type)
      : encodeSubOperationId(accountId, a4Op.tx.hash, type, n);
  };

  const makeOp: MakeOp = (type, value, assetPath) => ({
    id: makeId(type, assetPath),
    hash: a4Op.tx.hash,
    accountId,
    type,
    value,
    fee: bnFees,
    blockHash,
    blockHeight,
    senders,
    recipients,
    date,
    transactionSequenceNumber: txSeq,
    hasFailed: a4Op.failed,
    extra: buildExtra(details, a4Op.feePayer, assetPath, address),
  });

  const parts = a4Op.parts;
  if (ledgerOpType === "NFT_IN" || ledgerOpType === "NFT_OUT") {
    return parts?.length ? feeOnlyOperations(parts, address, makeOp) : [];
  }
  if (parts?.length) {
    return buildOpsFromParts(parts, address, ledgerOpType, bnFees, a4Op.failed, makeOp);
  }

  return buildOpsFromAssets(a4Op.assets, ledgerOpType, bnFees, a4Op.failed, makeOp);
}

/*
 * Wraps any A4 call with a datacenter-roam retry loop. 412 = the account is registered, but on a
 * different DC than the one we hit. On each 412: clear the registration cache (the cached key is
 * DC-specific; keeping it would let ensureA4Registered short-circuit without re-registering on the
 * new DC), re-register on the current DC, then retry fn from scratch. Any other status (5xx, 422,
 * transport) is rethrown immediately. maxRetries caps how many re-roam attempts are allowed;
 * passing 0 means a single attempt with no retries.
 */
export async function withDcRoamRetry<T>(
  client: A4Client,
  a4AccountId: string,
  address: string,
  chain: string,
  fn: () => Promise<T>,
  maxRetries: number,
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (rawErr) {
      // Rethrown as-is: normalising it to an `A4HttpError` would erase the type the caller uses to
      // log a malformed A4 history apart from a transport failure. It is not a DC roam either.
      if (rawErr instanceof Error && rawErr.name === "PaginationIntegrityError") throw rawErr;
      const err = toA4HttpError(rawErr);

      if (err.status !== 412 || attempt >= maxRetries) {
        logA4({
          level: "warn",
          message: `A4 read failing over to delegate: ${err.message}`,
          decision: err.status === 412 ? "read_retries_exhausted" : "read_failover_reason",
          chain,
          status: err.status,
          error: err,
        });
        throw err;
      }

      attempt++;
      logA4({
        level: "info",
        message: `A4 read hit a DC roam (412), retrying (attempt ${attempt}/${maxRetries})`,
        decision: "read_retry_dc_roam",
        chain,
        status: 412,
      });
      clearA4RegistrationCache();
      await ensureA4Registered(client, a4AccountId, [address], chain);
    }
  }
}

/*
 * We adapt each page before handing it to paginateOperations, not after. One A4OperationView is
 * one transaction, but `adaptA4OperationToLiveOperation` can expand it into several Live
 * operations (`parts`/`assets`) -- bounding the walk on raw views, then adapting the whole result
 * in one flatMap afterward, would let `maxOperations` transactions with a heavy fan-out still
 * produce millions of operations, the same nested-payload shape the delegate path's own bound
 * exists to prevent. Adapting per page means `items.length` inside `paginateOperations` already
 * counts what actually gets retained.
 *
 * This relies on `paginateOperations` following an advancing cursor through an empty page (a page
 * whose raw views all map to `[]` -- NFT or failed-incoming -- looks empty once adapted) rather
 * than reading it as end of stream; adapting afterward used to be required to avoid exactly that
 * misread, before that case was supported.
 *
 * DC roaming is handled by withDcRoamRetry: on 412 the full pagination is restarted from page 1
 * (nextToken cursors are DC-scoped and invalid across a datacenter switch). Any other error is
 * rethrown so the caller can fall back to the coin-module delegate.
 */
export interface FetchA4OperationsResult {
  operations: Operation[];
  // See `PaginateOperationsResult` -- true only when the walk stopped on the bound, not on a
  // clean end of stream. The caller must not merge this result with older stored data: the walk
  // never found out whether it would have reached back to `minHeight`.
  bounded: boolean;
}

export interface FetchA4OperationsOptions {
  liveAccountId: string;
  address: string;
  chain: string;
  minHeight: number;
  maxDcRoamRetries: number;
  maxOperations?: number;
  pageSize?: number;
  /** Awaited only when a page holds an event, so a chain without events never loads the family hooks. */
  loadEventContext: () => Promise<Pick<A4EventContext, "reviveFamilyExtra" | "feesPayerRule">>;
}

export async function fetchA4Operations(
  client: A4Client,
  a4AccountId: string,
  options: FetchA4OperationsOptions,
): Promise<FetchA4OperationsResult> {
  const {
    liveAccountId,
    address,
    chain,
    minHeight,
    maxDcRoamRetries,
    maxOperations,
    pageSize,
    loadEventContext,
  } = options;
  let counts = newSourceCounts();
  let eventHooks: ReturnType<typeof loadEventContext> | undefined;
  const getEventContext = async (hasEvent: boolean): Promise<A4EventContext> => {
    if (!hasEvent) return { chain, counts };
    eventHooks ??= loadEventContext();
    return { ...(await eventHooks), chain, counts };
  };
  // `size` is what bounds one response, `maxOperations` what bounds the walk -- the same two
  // gates the delegate path has, and only the first protects against a single huge response
  // materialising before the walk gets a say. Omitted when unset, which is A4's own default.
  const fetchAdaptedPage = (cursor: string | undefined) =>
    client
      .listOperations(a4AccountId, {
        blocks: [minHeight, "latest"],
        order: "DESC",
        token: cursor,
        ...(pageSize !== undefined ? { size: pageSize } : {}),
      })
      .then(async r => {
        const a4Ops = r.data?.items ?? [];
        const context = await getEventContext(
          a4Ops.some(a4Op => hasCoinFrameworkOperationsEvent(a4Op, address)),
        );
        return {
          items: a4Ops.flatMap(a4Op =>
            adaptA4OperationToLiveOperation(liveAccountId, address, a4Op, context),
          ),
          next: r.data?.nextToken,
        };
      });

  const { items, bounded } = await withDcRoamRetry(
    client,
    a4AccountId,
    address,
    chain,
    () => {
      counts = newSourceCounts();
      return paginateOperations(
        fetchAdaptedPage,
        maxOperations,
        op => op.blockHeight ?? undefined,
        // The adapter stores epoch 0 for a row with no block time: not a time to group on.
        op => op.date.getTime() || undefined,
      );
    },
    maxDcRoamRetries,
  );
  logA4({
    level: "info",
    message: `A4 operations read: event=${counts.event} event_empty=${counts.eventEmpty} parts=${counts.parts} pending=${counts.pending} ignored=${counts.ignored}`,
    decision: "operations_source_counts",
    chain,
  });
  return { operations: items, bounded };
}

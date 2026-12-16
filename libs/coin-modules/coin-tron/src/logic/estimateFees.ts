import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { FeeEstimation, TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  DEFAULT_TRC20_FEES_LIMIT,
  fetchTronAccount,
  getChainParameters,
  getTronAccountNetwork,
  triggerConstantContract,
} from "../network";
import { decode58Check } from "../network/format";
import type { AccountTronAPI, ChainParameters } from "../network/types";
import { abiEncodeTrc20Transfer } from "../network/utils";
import type { NetworkInfo, TronMemo, TronTxData } from "../types";
import {
  EnergyRentInsufficientBalance,
  EnergyRentUnsupportedIntent,
  TronifyApiError,
} from "../types/errors";
import {
  ACTIVATION_FEES,
  MEMO_FEE_PESSIMISTIC,
  STANDARD_FEES_NATIVE,
  STANDARD_FEES_TRC_20,
  SUN_PER_TRX,
  TRONIFY_PAY_ASSET,
  parseRentPayCoin,
  payAssetBaseUnits,
  tronifyPayAsset,
  type RentPayCoin,
  type SponsoredFeeAsset,
} from "./constants";
import { getBalance } from "./getBalance";
import { findBalance } from "./utils";
import { getEnergyRentQuote } from "./energyRent";
import type { EnergyRentQuote, EnergyRentRequest } from "./energyRent";
import {
  assertPayCoinEnabled,
  maxRentBaseUnits,
  rentPriceMargin,
} from "./energyRent/paymentPolicy";

type TronIntent = TransactionIntent<TronMemo, TronTxData>;

/**
 * Resource telemetry behind a Tron fee estimate, surfaced through `FeeEstimation.parameters` so the
 * UI can explain *why* a fee is what it is (the LIVE-33341 energy/bandwidth tooltip) and so
 * `validateIntent` can warn on an energy shortfall.
 *
 * Plain integer **strings** so nothing has to depend on a `BigNumber` shape crossing the untyped
 * `feeParameters` channel the generic layer carries these on. Telemetry only — fee *method*
 * selection is ADR-050's `listFeeOptions`, not this.
 */
export type TronResourceBreakdown = {
  energyRequired: string;
  energyAvailable: string;
  bandwidthRequired: string;
  bandwidthAvailable: string;
  /** False when the energy simulation failed and `energyRequired` is a pessimistic sentinel. */
  energyEstimated: boolean;
  /** What the transfer takes from the resources the account had before any rent, own first. An
   * estimate: a rent covers the whole need, so this and `energyRented` can exceed `energyRequired`. */
  energyFromAccount: string;
  bandwidthFromAccount: string;
  /** Rented for the transfer; leaves out what the provider adds for its own payment. */
  energyRented: string;
  /**
   * The `fee_limit` a crafted TRC-20 transaction must carry; absent on native/TRC-10, which have no
   * such field. Deliberately separate from `value`: `value` is the *fee* — net of the sender's own
   * energy, and `0` when energy covers the transfer — while this is a *ceiling* on what the TVM may
   * burn, so pinning the ceiling to `value` reverts OUT_OF_ENERGY (LIVE-36865). `craftTransaction`
   * reads it back out of `customFees.parameters`.
   */
  feeLimit?: string;
};

// UTF-8 byte length of a memo that will land in `raw_data.data`. A memo only reaches the chain on a
// native or TRC-10 send (`craftSend` rejects it for TRC-20), so it is zero everywhere else. The
// `kind === "memo"` guard mirrors `craftSend` exactly: pricing a memo the crafter would drop would
// over-quote it.
const memoByteLength = (intent: TronIntent): number => {
  if (intent.type !== "send" || intent.asset.type === "trc20") return 0;
  const memo =
    "memo" in intent && intent.memo?.type === "string" && intent.memo.kind === "memo"
      ? intent.memo.value
      : "";
  return memo ? Buffer.byteLength(memo, "utf8") : 0;
};

// Byte sizes of the fully signed transaction (raw_data + signature + protobuf wrapping).
// craftTransaction's raw_data_hex alone would underestimate by ~50%: it excludes the signature and
// the outer envelope.
export const estimatedTxSize = (intent: TronIntent): number => {
  switch (intent.type) {
    case "send":
      // A memo rides in `raw_data.data`, so it grows the serialized size (and thus any bandwidth burn)
      // by its byte length; the few-byte protobuf field overhead is negligible against these estimates.
      if (intent.asset.type === "trc10") return 285 + memoByteLength(intent); // TransferAssetContract
      if (intent.asset.type === "trc20") return 350; // TriggerSmartContract
      return 270 + memoByteLength(intent); // TransferContract
    case "freeze":
    case "unfreeze":
    case "claimReward":
    case "withdrawExpireUnfreeze":
    case "unDelegateResource":
    case "legacyUnfreeze":
      return 260;
    case "vote": {
      // Each vote adds a ~19-byte protobuf entry, so a flat estimate under-prices multi-vote
      // transactions.
      const votes = intent.data?.votes?.length ?? 0;
      return 290 + votes * 19;
    }
    default:
      throw new Error(`unsupported Tron intent type for fee estimation: ${intent.type}`);
  }
};

export const estimateEnergy = async (
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
): Promise<number> => {
  // Only a TRC20 *transfer* burns energy. Resource-staking modes never do, even when the intent
  // still carries a token asset from a previously-selected sub-account.
  if (intent.type !== "send" || intent.asset.type !== "trc20" || !intent.asset.assetReference) {
    return 0;
  }

  // A zero-amount non-max send is headed for `AmountRequired`, so there is nothing to price — and
  // `transfer(to, 0)` can revert, which would show the flat TRC20 fallback fee next to the amount
  // error.
  if (intent.amount === 0n && !intent.useAllAmount) return 0;

  // A send-max intent carries amount 0 until the max is resolved, and `transfer(to, 0)` can take a
  // cheaper contract path than the real amount. Simulate with the token balance instead.
  let simulatedAmount = new BigNumber(intent.amount.toString());
  if (intent.useAllAmount) {
    simulatedAmount = await tokenBalance(
      logger,
      config,
      intent.sender,
      intent.asset.assetReference,
    );
  }

  const response = await triggerConstantContract(logger, config, {
    ownerAddress: decode58Check(intent.sender),
    contractAddress: decode58Check(intent.asset.assetReference),
    functionSelector: "transfer(address,uint256)",
    parameter: abiEncodeTrc20Transfer(decode58Check(intent.recipient), simulatedAmount),
  });
  // A reverted simulation reports an unreliable energy_used — surface it. java-tron keeps
  // `result.result` true on a REVERT and flags it only on the returned transaction.
  const reverted = response.transaction?.ret?.[0]?.ret === "FAILED";
  if (response.result?.result === false || reverted) {
    throw new Error(
      `triggerConstantContract failed: ${response.result?.code ?? "unknown"} ${response.result?.message ?? ""}`.trim(),
    );
  }
  // A successful simulation that omits energy_used (or returns a non-numeric value) is uncertainty,
  // not "0 energy". Defaulting to 0 would let a TRC20 transfer report a zero/under-stated fee; throw
  // so callers fall back to the pessimistic flat fee instead.
  const energyUsed = response.energy_used;
  if (energyUsed === undefined || !Number.isFinite(energyUsed)) {
    throw new Error("triggerConstantContract returned no energy_used for a TRC20 transfer");
  }
  return energyUsed;
};

async function tokenBalance(
  logger: Logger,
  config: TronCoinConfig,
  sender: string,
  assetReference: string,
): Promise<BigNumber> {
  const balances = await getBalance(logger, config, sender);
  const match = findBalance({ type: "trc20", assetReference }, balances);
  return new BigNumber((match?.value ?? 0n).toString());
}

// java-tron's BandwidthProcessor tries the staked and the free pool independently and consumes each
// all-or-nothing: when neither covers the whole transaction it burns `bytes * TRANSACTION_FEE` for
// the *entire* size, never just the shortfall (chainbase BandwidthProcessor#consumeBandwidth).
export const computeBandwidthFee = (
  size: number,
  networkInfo: NetworkInfo,
  params: ChainParameters,
): BigNumber => {
  const [covered] = coveredByBandwidth([size], networkInfo);
  return covered ? new BigNumber(0) : new BigNumber(size).multipliedBy(params.transactionFee);
};

/** Whether the account's bandwidth covers each transaction, given in broadcast order: each one leaves
 * less for the next. */
const coveredByBandwidth = (sizes: number[], networkInfo: NetworkInfo): boolean[] => {
  const pools = [stakedBandwidth(networkInfo), freeBandwidth(networkInfo)];
  return sizes.map(size => {
    const pool = pools.findIndex(available => available.gte(size));
    if (pool === -1) return false;
    pools[pool] = pools[pool].minus(size);
    return true;
  });
};

// Rounded up from real payments: 345 bytes in USDT; in TRX 267, or 268 from about 2.1 TRX.
const RENT_PAYMENT_SIZE: Record<RentPayCoin, number> = { USDT: 350, TRX: 270 };

/** TRX burned on top of the rent, in sun, by each transaction of a sponsored send. */
export type RentNetworkFees = { rentPayment: bigint; transfer: bigint };

/** Prices the rent payment, then the transfer, against the same bandwidth. Neither burns energy: the
 * rent covers the transfer's, and Tronify delegates what a USDT payment needs before sending it. */
const computeRentNetworkFees = (
  sizes: { rentPayment: number; transfer: number },
  topUpSun: BigNumber,
  networkInfo: NetworkInfo,
  params: ChainParameters,
): { networkFees: RentNetworkFees; transferCovered: boolean } => {
  const [paymentCovered, transferCovered] = coveredByBandwidth(
    [sizes.rentPayment, sizes.transfer],
    networkInfo,
  );
  let topUpLeft = topUpSun;
  const burnAfterTopUp = (covered: boolean, size: number): bigint => {
    const burn = new BigNumber(covered ? 0 : size).multipliedBy(params.transactionFee);
    const paidByTopUp = BigNumber.minimum(burn, topUpLeft);
    topUpLeft = topUpLeft.minus(paidByTopUp);
    return BigInt(burn.minus(paidByTopUp).toFixed());
  };
  const rentPayment = burnAfterTopUp(paymentCovered, sizes.rentPayment);
  const transfer = burnAfterTopUp(transferCovered, sizes.transfer);
  return { networkFees: { rentPayment, transfer }, transferCovered };
};

export const computeEnergyFee = (
  energyNeeded: number,
  networkInfo: NetworkInfo,
  params: ChainParameters,
): BigNumber => {
  const missing = BigNumber.maximum(
    0,
    new BigNumber(energyNeeded).minus(energyAvailable(networkInfo)),
  );
  return missing.multipliedBy(params.energyFee);
};

// Unlike the fee, the ceiling is sized against the *gross* energy cost and ignores the sender's
// pool: that pool can drain between estimating and executing, and a ceiling below the real cost
// reverts OUT_OF_ENERGY with the bandwidth already burned. Only ratchets up from the chain
// default, so an unusually expensive transfer — activating the recipient's token balance roughly
// doubles a USDT transfer — still clears.
const trc20FeeLimit = (grossEnergyCost?: BigNumber): string =>
  BigNumber.maximum(grossEnergyCost ?? 0, DEFAULT_TRC20_FEES_LIMIT)
    .integerValue(BigNumber.ROUND_CEIL)
    .toFixed();

// Each pool is clamped to ≥ 0 on its own: a node reporting used > limit in one pool must not eat
// into the other's availability.
const freeBandwidth = (networkInfo: NetworkInfo): BigNumber =>
  BigNumber.maximum(0, networkInfo.freeNetLimit.minus(networkInfo.freeNetUsed));

const stakedBandwidth = (networkInfo: NetworkInfo): BigNumber =>
  BigNumber.maximum(0, networkInfo.netLimit.minus(networkInfo.netUsed));

// Telemetry total only. A consumer must NOT read `bandwidthRequired <= bandwidthAvailable` as "no
// fee": the pools are consumed independently, so a transaction larger than either one alone is
// charged in full even when the sum would cover it. `computeBandwidthFee` is the only fee authority.
const bandwidthAvailable = (networkInfo: NetworkInfo): BigNumber =>
  freeBandwidth(networkInfo).plus(stakedBandwidth(networkInfo));

const energyAvailable = (networkInfo: NetworkInfo): BigNumber =>
  BigNumber.maximum(0, networkInfo.energyLimit.minus(networkInfo.energyUsed));

const computeActivationFee = (
  intent: TronIntent,
  recipientAccount: AccountTronAPI | undefined,
  params: ChainParameters,
): BigNumber => {
  if (intent.type !== "send") return new BigNumber(0);
  if (recipientAccount) return new BigNumber(0);
  // Charged for a native TransferContract only. TRON burns the create-account fee whenever it
  // activates an address, regardless of how much bandwidth the sender has staked — so this is not
  // gated on the sender's bandwidth, which would under-quote a well-staked sender by the whole fee.
  //
  // Whether TRON also charges it on a TransferAssetContract (TRC-10) to an unactivated address is
  // unverified — TRC-10 consumes no energy, so it cannot be "covered by energy" either.
  if (intent.asset.type !== "native") return new BigNumber(0);
  return new BigNumber(params.createAccountFee).plus(params.createNewAccountFeeInSystemContract);
};

// Pessimistic fallback when on-chain estimation fails — over-estimates rather than failing.
// Native/TRC10 worst case: activation fee (recipient inactive) + standard bandwidth burn, plus the
// memo fee when a memo is present (its live value is unknowable here, so assume the 1 TRX mainnet one).
const fallbackFee = (intent: TronIntent): bigint => {
  if (isTrc20Send(intent)) {
    return BigInt(STANDARD_FEES_TRC_20.toString());
  }
  const memoFee = memoByteLength(intent) > 0 ? MEMO_FEE_PESSIMISTIC : new BigNumber(0);
  return BigInt(ACTIVATION_FEES.plus(STANDARD_FEES_NATIVE).plus(memoFee).toString());
};

const isTrc20Send = (intent: TronIntent): boolean =>
  intent.type === "send" && intent.asset.type === "trc20";

// Fetches the three network inputs shared by estimateFees and computeFeesRaw — extracted to avoid
// duplicating the Promise.all in both callers.
async function fetchTronFeeInputs(
  logger: Logger,
  config: TronCoinConfig,
  transactionIntent: TronIntent,
): Promise<{
  networkInfo: NetworkInfo;
  recipientAccount: AccountTronAPI | undefined;
  chainParams: ChainParameters;
}> {
  const [networkInfo, recipientAccount, chainParams] = await Promise.all([
    getTronAccountNetwork(logger, config, transactionIntent.sender),
    // Only native sends need the recipient account for the activation-fee branch, and only once a
    // recipient exists: `prepareTransaction` estimates on every transaction change, so an empty
    // recipient would send `/v1/accounts/` with no address, and `fetchTronAccount` propagates that
    // failure into the outer catch — quoting the pessimistic flat fee before the user has typed
    // anything.
    transactionIntent.type === "send" &&
    transactionIntent.asset.type === "native" &&
    transactionIntent.recipient
      ? fetchTronAccount(logger, config, transactionIntent.recipient).then(accounts => accounts[0])
      : Promise.resolve<AccountTronAPI | undefined>(undefined),
    getChainParameters(logger, config),
  ]);
  return { networkInfo, recipientAccount, chainParams };
}

// Internal: compute fee from a pre-fetched energyNeeded. Does NOT catch — callers decide
// whether to fall back. Returns networkInfo and chainParams alongside the fee so callers can build
// a TronResourceBreakdown, including its `feeLimit` ceiling, without a second network round-trip.
async function computeFeesRaw(
  logger: Logger,
  config: TronCoinConfig,
  transactionIntent: TronIntent,
  energyNeeded: number,
): Promise<{ value: bigint; networkInfo: NetworkInfo; chainParams: ChainParameters }> {
  const { networkInfo, recipientAccount, chainParams } = await fetchTronFeeInputs(
    logger,
    config,
    transactionIntent,
  );

  const total = computeBandwidthFee(estimatedTxSize(transactionIntent), networkInfo, chainParams)
    .plus(computeEnergyFee(energyNeeded, networkInfo, chainParams))
    .plus(computeActivationFee(transactionIntent, recipientAccount, chainParams));

  return {
    value: BigInt(total.integerValue(BigNumber.ROUND_CEIL).toFixed()),
    networkInfo,
    chainParams,
  };
}

export async function estimateFees(
  logger: Logger,
  config: TronCoinConfig,
  transactionIntent: TronIntent,
): Promise<FeeEstimation> {
  // Deliberately outside the try: an unsupported mode is a caller bug, not a network failure, so it
  // must reject instead of being priced at the pessimistic fallback fee below.
  const size = estimatedTxSize(transactionIntent);

  try {
    const { networkInfo, recipientAccount, chainParams } = await fetchTronFeeInputs(
      logger,
      config,
      transactionIntent,
    );

    const energyPool = energyAvailable(networkInfo);
    let energyRequired: BigNumber;
    let energyEstimated = true;
    try {
      energyRequired = new BigNumber(
        await estimateEnergy(logger, config, transactionIntent),
      ).integerValue(BigNumber.ROUND_CEIL);
    } catch (err) {
      // The simulation is the only way to know the real energy cost. Report one more than available
      // so the tooltip and `validateIntent` both read "insufficient" rather than "covered", and price
      // the transaction at the flat fee below.
      logger("tron/estimateFees", "energy simulation failed, reporting insufficient energy", {
        err,
      });
      energyRequired = energyPool.plus(1);
      energyEstimated = false;
    }

    // Only a real simulation may raise the ceiling: `energyRequired` is otherwise a sentinel sized
    // from the sender's own pool, so it would raise the cap off a number that measures nothing.
    const measuredEnergyCost = energyEstimated
      ? energyRequired.multipliedBy(chainParams.energyFee)
      : undefined;
    const [coveredByAccount] = coveredByBandwidth([size], networkInfo);
    const breakdown: TronResourceBreakdown = {
      energyRequired: energyRequired.toFixed(),
      energyAvailable: energyPool.toFixed(),
      bandwidthRequired: String(size),
      bandwidthAvailable: bandwidthAvailable(networkInfo).toFixed(),
      energyEstimated,
      energyFromAccount: energyEstimated
        ? BigNumber.minimum(energyRequired, energyPool).toFixed()
        : "0",
      bandwidthFromAccount: coveredByAccount ? String(size) : "0",
      energyRented: "0",
      feeLimit: isTrc20Send(transactionIntent) ? trc20FeeLimit(measuredEnergyCost) : undefined,
    };

    // An unmeasurable energy cost is uncertainty, not a 1-energy shortfall: charge the flat fee.
    if (!energyEstimated && isTrc20Send(transactionIntent)) {
      return withBreakdown(BigInt(STANDARD_FEES_TRC_20.toString()), breakdown);
    }

    // A memo burns a flat, chain-configured fee on top of bandwidth (TIP-387), charged independently of
    // the bandwidth burn. java-tron charges it whenever `raw_data.data` is non-empty regardless of
    // contract type (`Manager#consumeMemoFee`), so native and TRC-10 both pay it; 0 on pre-TIP-387 chains.
    const memoFee =
      memoByteLength(transactionIntent) > 0 ? new BigNumber(chainParams.memoFee) : new BigNumber(0);

    const total = computeBandwidthFee(size, networkInfo, chainParams)
      .plus(computeEnergyFee(energyRequired.toNumber(), networkInfo, chainParams))
      .plus(computeActivationFee(transactionIntent, recipientAccount, chainParams))
      .plus(memoFee);

    return withBreakdown(BigInt(total.integerValue(BigNumber.ROUND_CEIL).toFixed()), breakdown);
  } catch (err) {
    logger("tron/estimateFees", "falling back to pessimistic constants", { err });
    // Network data is unavailable, so the resource pools are unknown rather than zero. Report a
    // non-zero requirement against a zero pool: the fee is flat and the tooltip must not claim
    // resources cover it.
    return withBreakdown(fallbackFee(transactionIntent), {
      energyRequired: isTrc20Send(transactionIntent) ? "1" : "0",
      energyAvailable: "0",
      bandwidthRequired: String(size),
      bandwidthAvailable: "0",
      energyEstimated: false,
      energyFromAccount: "0",
      bandwidthFromAccount: "0",
      energyRented: "0",
      // No simulation survived, so there is nothing to size the ceiling against — same rule as the
      // `energyEstimated` gate above: only a real measurement may raise it off the default.
      feeLimit: isTrc20Send(transactionIntent) ? trc20FeeLimit() : undefined,
    });
  }
}

const withBreakdown = (value: bigint, breakdown: TronResourceBreakdown): FeeEstimation => ({
  value,
  parameters: { ...breakdown },
});

// Defaults used when the remote coin-config (energyRent.tronify) doesn't override them.
// 10-min fastTrade window matching the UI's fee-quote TTL.
const DEFAULT_TRONIFY_RENTAL_DURATION_SECONDS = 600;
// Bandwidth top-up Tronify bundles with each rental to cover the transaction's bandwidth cost — 0.8 TRX (not SUN).
const DEFAULT_TRONIFY_RENTAL_EXTRA_TRX = 0.8;

// Remote coin-config is unvalidated JSON: a provided value that isn't a finite number >= min is a
// misconfiguration, not a valid override. Fall back to the default and log it — so a config typo is
// debuggable instead of silently sending a malformed/negative quote request.
const readRentalParam = (
  logger: Logger,
  value: unknown,
  fallback: number,
  min: number,
  name: string,
): number => {
  if (value === undefined) return fallback;
  if (typeof value === "number" && Number.isFinite(value) && value >= min) return value;
  logger("tron/estimateFees", `ignoring invalid coin-config ${name}, using default`, { value });
  return fallback;
};

// extraTrxNum takes 0 or [0.8, 500]. 0 rents without a top-up, so the user's TRX would pay for any
// bandwidth they lack; like 0.1 or 600, it falls back to the default.
const readExtraTrx = (logger: Logger, value: unknown): number => {
  if (value === undefined) return DEFAULT_TRONIFY_RENTAL_EXTRA_TRX;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0.8 && value <= 500) {
    return value;
  }
  logger("tron/estimateFees", "ignoring invalid coin-config rentalExtraTrx, using default", {
    value,
  });
  return DEFAULT_TRONIFY_RENTAL_EXTRA_TRX;
};

// Tronify sells the bandwidth top-up with a USDT payment only.
const rentalTerms = (
  logger: Logger,
  config: TronCoinConfig,
  payCoin: RentPayCoin,
): { durationSeconds: number; extraTrx?: number } => {
  const tronifyConfig = config.energyRent?.tronify;
  const durationSeconds = readRentalParam(
    logger,
    tronifyConfig?.rentalDurationSeconds,
    DEFAULT_TRONIFY_RENTAL_DURATION_SECONDS,
    1,
    "rentalDurationSeconds",
  );
  if (payCoin === "TRX") return { durationSeconds };
  return { durationSeconds, extraTrx: readExtraTrx(logger, tronifyConfig?.rentalExtraTrx) };
};

type RentQuote = {
  rent: bigint;
  networkFees: RentNetworkFees;
  originalValue: bigint;
  breakdown: TronResourceBreakdown;
};

// Shared by the framework estimate and the seam quote. Throws on any error — including Tronify API
// failures — as the caller must handle unavailability explicitly (no silent fallback, per ADR-050
// Option 3 AC).
async function quoteTronifyRent(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
  payCoin: RentPayCoin,
): Promise<RentQuote> {
  if (intent.type !== "send" || intent.asset.type !== "trc20" || !intent.asset.assetReference) {
    throw new EnergyRentUnsupportedIntent(
      "Tronify fee option is only available for TRC-20 send intents",
    );
  }

  // prepareTransaction re-estimates on every change, so this can run before a recipient is entered.
  // Guard explicitly: estimateEnergy would otherwise reach decode58Check("") and throw an opaque
  // bs58check error instead of a clear one (no silent fallback, per ADR-050 Option 3).
  if (!intent.recipient) {
    throw new EnergyRentUnsupportedIntent("Tronify fee estimation requires a recipient");
  }
  assertPayCoinEnabled(config, payCoin);

  // Single energy simulation; result feeds both the standard burn calc and the Tronify quote.
  const energyNeeded = await estimateEnergy(logger, config, intent);

  // Rental params are remote-configurable via coin-config (energyRent.tronify), so they can be
  // tuned without a release; fall back to the defaults when unset.
  const terms = rentalTerms(logger, config, payCoin);
  const rentedEnergy = BigInt(energyNeeded);

  // computeFeesRaw does not catch — any chain-params failure propagates here (no silent fallback
  // on originalValue, per ADR-050 Option 3). Both calls are independent once energyNeeded is
  // known, so they run in parallel to keep pricing latency minimal.
  const [{ value: originalValue, networkInfo, chainParams }, quote] = await Promise.all([
    computeFeesRaw(logger, config, intent, energyNeeded),
    getEnergyRentQuote(logger, config, {
      payerAddress: intent.sender,
      receiverAddress: intent.sender, // energy is delegated to the sender (they call the contract)
      payCoin,
      energy: BigInt(energyNeeded),
      rentedEnergy,
      ...terms,
    }),
  ]);

  const rent = payAssetBaseUnits(parseQuotedAmount(quote, payCoin), payCoin);
  // Withdraws the option on Review rather than offering a rent the craft would refuse.
  const cap = maxRentBaseUnits(logger, config, payCoin);
  if (rent.isGreaterThan(cap)) {
    throw new TronifyApiError(
      `Tronify quoted ${rent.toFixed()} ${payCoin} base units, above the ${cap.toFixed()} cap`,
    );
  }

  const transferSize = estimatedTxSize(intent);
  const { networkFees, transferCovered } = computeRentNetworkFees(
    { rentPayment: RENT_PAYMENT_SIZE[payCoin], transfer: transferSize },
    trxToSun(terms.extraTrx ?? 0),
    networkInfo,
    chainParams,
  );

  // Populate a breakdown so validateIntent/resolveFeeContext doesn't fire an extra estimateFees
  // RPC on every keystroke for the Tronify path (resolveFeeContext gates re-estimation on whether
  // customFees?.parameters carries a valid TronResourceBreakdown).
  const breakdown: TronResourceBreakdown = {
    energyRequired: String(energyNeeded),
    energyAvailable: energyAvailable(networkInfo).toFixed(),
    bandwidthRequired: String(transferSize),
    bandwidthAvailable: bandwidthAvailable(networkInfo).toFixed(),
    energyEstimated: true,
    energyFromAccount: BigNumber.minimum(energyNeeded, energyAvailable(networkInfo)).toFixed(),
    bandwidthFromAccount: transferCovered ? String(transferSize) : "0",
    energyRented: rentedEnergy.toString(),
    // Rented energy should cover the burn, but the ceiling still has to survive a rental that lands
    // short or late, so it is sized from the simulation rather than left at the flat default.
    feeLimit: trc20FeeLimit(new BigNumber(energyNeeded).multipliedBy(chainParams.energyFee)),
  };

  return { rent: BigInt(rent.toFixed()), networkFees, originalValue, breakdown };
}

const trxToSun = (trx: number): BigNumber =>
  new BigNumber(trx).multipliedBy(SUN_PER_TRX).integerValue(BigNumber.ROUND_FLOOR);

/**
 * Estimate fees for the Tronify energy-rent option (TRC-20 transfers only).
 *
 * `value` is all the option costs in its `feeAsset`: the rent in USDT, or the rent plus the burned
 * TRX when it is paid in TRX. `originalValue` is the standard burn in sun.
 */
export async function estimateTronifyFees(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
  payCoin: RentPayCoin = "USDT",
): Promise<FeeEstimation> {
  const { rent, networkFees, originalValue, breakdown } = await quoteTronifyRent(
    logger,
    config,
    intent,
    payCoin,
  );
  const burnedFeeAsset = payCoin === "TRX" ? networkFees.rentPayment + networkFees.transfer : 0n;
  return {
    value: rent + burnedFeeAsset,
    originalValue,
    parameters: {
      ...breakdown,
      rentPaymentNetworkFee: networkFees.rentPayment.toString(),
      transferNetworkFee: networkFees.transfer.toString(),
    },
  };
}

/** Context-free Tronify quote for an app that has no framework `Context` to build. Propagates
 * `estimateTronifyFees`' throw on unavailability. `value` is the rent alone, which the user approves
 * and `buildEnergyRentRequest` takes back; `networkFees` comes on top, always in sun. */
export async function estimateSponsoredFeeQuote(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
  payCoin: RentPayCoin = "USDT",
): Promise<{
  feeAsset: SponsoredFeeAsset;
  value: bigint;
  networkFees: RentNetworkFees;
  originalValue: bigint;
  resources: TronResourceBreakdown;
}> {
  const { rent, networkFees, originalValue, breakdown } = await quoteTronifyRent(
    logger,
    config,
    intent,
    payCoin,
  );
  return {
    feeAsset: tronifyPayAsset(payCoin),
    value: rent,
    networkFees,
    originalValue,
    resources: breakdown,
  };
}

async function usdtLeftForRent(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
): Promise<BigNumber> {
  const sendsUsdt =
    "assetReference" in intent.asset &&
    intent.asset.assetReference === TRONIFY_PAY_ASSET.assetReference;
  const balance = await tokenBalance(
    logger,
    config,
    intent.sender,
    TRONIFY_PAY_ASSET.assetReference,
  );
  return balance.minus(sendsUsdt ? intent.amount.toString() : 0);
}

async function trxLeftForRent(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
): Promise<BigNumber> {
  const [balances, networkInfo, chainParams] = await Promise.all([
    getBalance(logger, config, intent.sender),
    getTronAccountNetwork(logger, config, intent.sender),
    getChainParameters(logger, config),
  ]);
  const native = balances.find(balance => balance.asset.type === "native");
  const spendable = (native?.value ?? 0n) - (native?.locked ?? 0n);
  const { networkFees } = computeRentNetworkFees(
    { rentPayment: RENT_PAYMENT_SIZE.TRX, transfer: estimatedTxSize(intent) },
    new BigNumber(0),
    networkInfo,
    chainParams,
  );
  return new BigNumber((spendable - networkFees.rentPayment - networkFees.transfer).toString());
}

/** Builds the energy-rent request so the app can hand it straight to `craftEnergyRentTransaction`
 * without computing energy or reading coin-config itself. `approvedFee` is the rent approved on
 * Review, in base units of `payCoin`. */
export async function buildEnergyRentRequest(
  logger: Logger,
  config: TronCoinConfig,
  intent: TronIntent,
  approvedFee: bigint,
  payCoin: RentPayCoin = "USDT",
): Promise<EnergyRentRequest> {
  if (intent.type !== "send" || intent.asset.type !== "trc20" || !intent.asset.assetReference) {
    throw new EnergyRentUnsupportedIntent("Energy rent is only available for TRC-20 send intents");
  }
  if (!intent.recipient) {
    throw new EnergyRentUnsupportedIntent("Energy rent requires a recipient");
  }
  // The affordability check below needs the exact amount, so the app resolves a max send first.
  if (intent.useAllAmount) {
    throw new EnergyRentUnsupportedIntent("Energy rent requires a resolved amount, not a max send");
  }
  if (approvedFee <= 0n) {
    throw new EnergyRentUnsupportedIntent("Energy rent requires the fee approved on Review");
  }
  assertPayCoinEnabled(config, payCoin);
  const approved = new BigNumber(approvedFee.toString());
  const cap = maxRentBaseUnits(logger, config, payCoin);
  if (approved.isGreaterThan(cap)) {
    throw new TronifyApiError(
      `The approved rent of ${approved.toFixed()} ${payCoin} base units is above the ${cap.toFixed()} cap`,
    );
  }

  const energyNeeded = BigInt(await estimateEnergy(logger, config, intent));

  // Checked on-chain before any order exists: a balance short of amount + rent would pay for energy
  // the transfer can never use.
  const readLeftForRent = payCoin === "TRX" ? trxLeftForRent : usdtLeftForRent;
  const leftForRent = await readLeftForRent(logger, config, intent);
  if (leftForRent.isLessThan(approved)) {
    throw new EnergyRentInsufficientBalance(
      payCoin === "TRX"
        ? "TRX balance does not cover the energy rent plus the network fees"
        : "USDT balance does not cover the transfer amount plus the energy rent",
    );
  }

  const withMargin = approved
    .multipliedBy(new BigNumber(1).plus(rentPriceMargin(logger, config)))
    .integerValue(BigNumber.ROUND_FLOOR);
  const ceiling = BigNumber.min(withMargin, cap, leftForRent);
  const { unit } = tronifyPayAsset(payCoin);
  return {
    payerAddress: intent.sender,
    receiverAddress: intent.sender,
    payCoin,
    energy: energyNeeded,
    rentedEnergy: energyNeeded,
    ...rentalTerms(logger, config, payCoin),
    maxPayCoinAmt: ceiling.shiftedBy(-unit.magnitude).toFixed(),
    maxPayCoinCode: unit.code,
  };
}

// A quote in another coin fails clearly rather than opaquely downstream (ADR-050 Option 3).
function parseQuotedAmount(quote: EnergyRentQuote, payCoin: RentPayCoin): BigNumber {
  if (parseRentPayCoin(quote.payCoinCode) !== payCoin) {
    throw new TronifyApiError(
      `Tronify returned unsupported payCoinCode: ${String(quote.payCoinCode)}; expected ${payCoin}`,
    );
  }
  const payCoinAmt = new BigNumber(String(quote.payCoinAmt));
  if (!payCoinAmt.isFinite() || !payCoinAmt.isGreaterThan(0)) {
    throw new TronifyApiError(
      `Tronify returned an invalid payCoinAmt: ${String(quote.payCoinAmt)}`,
    );
  }
  return payCoinAmt;
}

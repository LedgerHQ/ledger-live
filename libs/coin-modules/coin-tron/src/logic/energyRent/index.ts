import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../../config";
import { EnergyRentProviderNotConfigured, TronifyApiError } from "../../types/errors";
import {
  ENERGY_RENT_PAYMENT_MAX_EXPIRY_MS,
  ENERGY_RENT_PAYMENT_MAX_FEE_LIMIT,
  ENERGY_RENT_PAYMENT_MIN_TIME_LEFT_MS,
  RENT_PAYMENT_SIZE,
  TRONIFY_PAY_ASSET,
  TRX_UNIT,
  parseRentPayCoin,
  payAssetBaseUnits,
  type RentPayCoin,
} from "../constants";
import { getTronifyConfig } from "../../network/tronify";
import { decode58Check, encode58Check } from "../../network/format";
import { fetchTronAccount, getLastBlock, getTronAccountNetwork } from "../../network";
import { abiDecodeTrc20Transfer, type Trc20TransferData } from "../../network/utils";
import {
  decodeTransaction,
  isCanonicalTransferContractTx,
  isCanonicalTriggerSmartContractTx,
  signedTxBandwidth,
} from "../utils";
import type { RentDeliveryTerms } from "../rentDelivery";
import { simulateTransferEnergy } from "../transferEnergy";
import { assertPayCoinEnabled, maxRentBaseUnits, tronifyPaymentAddresses } from "./paymentPolicy";
import { tronifyProvider } from "./tronify";
import type {
  EnergyProvider,
  EnergyRentOrder,
  EnergyRentEligibility,
  EnergyRentQuote,
  EnergyRentRequest,
  EnergyRentSignedTransaction,
  VerifiedEnergyRentOrder,
} from "./types";

export * from "./types";
export * from "./signing";
export * from "./rejection";

/** The sole config-driven energy-rent provider resolver (energyProviders.ts's lookup is display-only). */
export function getEnergyProvider(config: TronCoinConfig): EnergyProvider {
  const energyRent = config.energyRent;
  if (!energyRent) {
    throw new EnergyRentProviderNotConfigured("No energy-rent provider configured");
  }
  if (energyRent.provider === "tronify") {
    // Gates raw-signing (craftRawTransaction): getTronifyConfig throws unless url + sourceFlag exist.
    getTronifyConfig(config);
    return tronifyProvider;
  }
  // `provider` comes from remote coin-config, so guard against an unknown value at runtime.
  throw new EnergyRentProviderNotConfigured(
    `Unsupported energy-rent provider: ${energyRent.provider}`,
  );
}

export function getEnergyRentQuote(
  logger: Logger,
  config: TronCoinConfig,
  request: EnergyRentRequest,
): Promise<EnergyRentQuote> {
  return getEnergyProvider(config).getQuote(logger, config, request);
}

export async function checkEnergyRentEligibility(
  logger: Logger,
  config: TronCoinConfig,
): Promise<EnergyRentEligibility> {
  return getEnergyProvider(config).checkEligibility(logger, config);
}

const rejected = (rule: string, message: string, fields?: Record<string, unknown>) =>
  new TronifyApiError(message, { ...fields, rule });

type ApprovedCost = { amount: BigNumber; payCoin: RentPayCoin };

const PLAIN_DECIMAL = /^\d+(\.\d+)?$/;

function trxPriceInSun(payCoinAmt: unknown): BigNumber | null {
  if (typeof payCoinAmt !== "string" || !PLAIN_DECIMAL.test(payCoinAmt)) return null;
  const sun = new BigNumber(payCoinAmt).shiftedBy(TRX_UNIT.magnitude);
  return sun.isInteger() ? sun : null;
}

// The ceiling and its coin code bind the order to the fee approved on Review.
function approvedCost({ maxPayCoinAmt, maxPayCoinCode, payCoin }: EnergyRentRequest): ApprovedCost {
  // No coin code with a ceiling fails closed: an amount alone can't rule out a cheaper-denomination underprice.
  if (maxPayCoinAmt === undefined || maxPayCoinCode === undefined) {
    throw rejected("ceiling", "Energy-rent request carries no approved cost ceiling and coin code");
  }
  if (maxPayCoinCode.toUpperCase() !== payCoin) {
    throw rejected(
      "payCoin",
      `Energy-rent request pays in ${payCoin}, but ${maxPayCoinCode} was approved`,
    );
  }
  const amount = new BigNumber(maxPayCoinAmt);
  if (!amount.isFinite()) {
    throw rejected("ceiling", `Energy-rent cost ceiling "${maxPayCoinAmt}" is not a number`);
  }
  return { amount, payCoin };
}

// getQuote and createOrder price independently; unchecked, the device could be handed payment
// bytes for more than the user approved.
function assertOrderWithinApprovedCost(
  approved: ApprovedCost,
  order: EnergyRentOrder,
  cap: BigNumber,
): void {
  if (parseRentPayCoin(order.payCoinCode) !== approved.payCoin) {
    throw rejected(
      "payCoin",
      `Energy-rent order is priced in ${String(order.payCoinCode)}, but ${approved.payCoin} was approved`,
    );
  }

  if (approved.payCoin === "TRX" && trxPriceInSun(order.payCoinAmt) === null) {
    throw rejected(
      "ceiling",
      "Cannot verify energy-rent cost: the order's TRX price is not a whole number of sun",
    );
  }
  const charged = new BigNumber(order.payCoinAmt);
  // Unparseable/negative payCoinAmt must fail, not silently compare false.
  if (!charged.isFinite() || charged.isNegative()) {
    throw rejected(
      "ceiling",
      `Cannot verify energy-rent cost: order returned "${order.payCoinAmt}"`,
    );
  }
  if (charged.isGreaterThan(approved.amount)) {
    const charge = payAssetBaseUnits(order.payCoinAmt, approved.payCoin);
    const withinCap = charge.isLessThanOrEqualTo(cap);
    throw rejected(
      "ceiling",
      `Energy-rent order costs ${order.payCoinAmt}, above the approved ${approved.amount.toFixed()}`,
      withinCap ? { payCoinAmt: order.payCoinAmt, payCoinCode: approved.payCoin } : undefined,
    );
  }
}

// abiDecodeTrc20Transfer tolerates trailing bytes and any address padding; the payment we sign must
// be exactly transfer(address,uint256), its address word in the TRON (41) or EVM (00) form.
const TRC20_TRANSFER_CALL = /^a9059cbb0{22}(00|41)[0-9a-f]{104}$/i;

function decodeStrictTrc20Transfer(data: unknown): Trc20TransferData | null {
  if (typeof data !== "string" || !TRC20_TRANSFER_CALL.test(data)) return null;
  return abiDecodeTrc20Transfer(data);
}

type DecodedContract = {
  type?: string;
  Permission_id?: number;
  provider?: string;
  ContractName?: string;
  parameter?: {
    type_url?: string;
    value?: {
      owner_address?: string;
      to_address?: string;
      amount?: number;
      contract_address?: string;
      data?: string;
      call_value?: number;
      call_token_value?: number;
      token_id?: number;
    };
  };
};

async function decodePayment(
  order: EnergyRentOrder,
): Promise<{ contracts: DecodedContract[]; rawData: Record<string, unknown> }> {
  try {
    const { raw_data } = await decodeTransaction(order.transaction.raw_data_hex);
    return {
      contracts: (raw_data.contract as DecodedContract[] | undefined) ?? [],
      rawData: raw_data,
    };
  } catch (cause) {
    throw new TronifyApiError(
      "Could not decode the energy-rent payment transaction for verification",
      { rule: "decode", cause },
    );
  }
}

const isUnset = (value: unknown): boolean =>
  value === undefined || value === null || (value as { length?: unknown }).length === 0;

// Tronify's payments set none of these: only the fields a plain transfer needs get signed.
function assertNoExtraFields(rawData: Record<string, unknown>, contract: DecodedContract): void {
  if (!isUnset(rawData.data)) throw rejected("memo", "Energy-rent payment carries a memo");
  if (!isUnset(rawData.scripts)) throw rejected("scripts", "Energy-rent payment carries scripts");
  if (!isUnset(rawData.auths)) {
    throw rejected("auths", "Energy-rent payment carries authorities");
  }
  if (contract.Permission_id !== undefined && contract.Permission_id !== 0) {
    throw rejected("permission", "Energy-rent payment is signed under a non-owner permission");
  }
}

// Binds the signed amount to the order, which is what the UI shows and reserves. A sub-unit quote
// may be paid rounded either way.
function assertTransferAmount(
  transfer: Trc20TransferData,
  order: EnergyRentOrder,
  cap: BigNumber,
): void {
  const approved = payAssetBaseUnits(order.payCoinAmt, "USDT");
  if (!approved.isFinite() || !approved.isGreaterThan(0)) {
    throw rejected(
      "amount",
      `Cannot verify energy-rent payment amount: approved "${order.payCoinAmt}"`,
    );
  }
  if (transfer.amount.isGreaterThan(approved)) {
    throw rejected(
      "amount",
      `Energy-rent payment moves ${transfer.amount.toFixed()} USDT base units, above the approved ${approved.toFixed()}`,
    );
  }
  const approvedFloor = new BigNumber(order.payCoinAmt)
    .shiftedBy(TRONIFY_PAY_ASSET.unit.magnitude)
    .integerValue(BigNumber.ROUND_FLOOR);
  if (!transfer.amount.isGreaterThan(0) || transfer.amount.isLessThan(approvedFloor)) {
    throw rejected(
      "amount",
      `Energy-rent payment moves ${transfer.amount.toFixed()} USDT base units, below the approved ${approvedFloor.toFixed()}`,
    );
  }
  if (transfer.amount.isGreaterThan(cap)) {
    throw rejected(
      "cap",
      `Energy-rent payment moves ${transfer.amount.toFixed()} USDT base units, above the ${cap.toFixed()} cap`,
    );
  }
}

/** Returns the payment's expiration. */
function assertPaymentWindow(rawData: Record<string, unknown>): number {
  const { fee_limit: feeLimit, expiration } = rawData;
  // fee_limit caps what the TVM may burn from the payer.
  if (
    feeLimit !== undefined &&
    !(typeof feeLimit === "number" && feeLimit <= ENERGY_RENT_PAYMENT_MAX_FEE_LIMIT)
  ) {
    throw rejected(
      "feeLimit",
      `Energy-rent payment carries fee_limit ${JSON.stringify(feeLimit)}, above the ${ENERGY_RENT_PAYMENT_MAX_FEE_LIMIT} sun bound`,
    );
  }

  // An expired payment moves no funds, but the network rejects it only after the user has signed.
  const now = Date.now();
  const latestExpiration = now + ENERGY_RENT_PAYMENT_MAX_EXPIRY_MS;
  if (
    typeof expiration !== "number" ||
    !Number.isFinite(expiration) ||
    expiration <= now ||
    expiration > latestExpiration
  ) {
    throw rejected(
      "expiration",
      `Energy-rent payment expires at ${JSON.stringify(expiration)}, outside the accepted (${now}, ${latestExpiration}] window`,
    );
  }
  return expiration;
}

function assertSignedByPayer(ownerAddress: string | undefined, request: EnergyRentRequest): void {
  // decode58Check and the decoder both yield lower-case 0x41-prefixed hex, so compare directly.
  if ((ownerAddress ?? "").toLowerCase() !== decode58Check(request.payerAddress).toLowerCase()) {
    throw rejected(
      "owner",
      "Energy-rent payment is signed from a different owner than the approved payer",
    );
  }
}

type PaymentLimits = { payees: ReadonlySet<string>; cap: BigNumber };

type VerifiedPayment = { expiresAt: number; payee: string; amount: BigNumber };

// Verifies the signed bytes themselves (not just provider-declared payCoinAmt/payCoinCode) match the
// approved USDT transfer — otherwise the device could sign a payment other than what was approved.
async function assertSignableUsdtPayment(
  request: EnergyRentRequest,
  order: EnergyRentOrder,
  limits: PaymentLimits,
): Promise<VerifiedPayment> {
  // The caller may approve any coin code; only a USDT payment can be decoded and bounded here.
  if (String(order.payCoinCode).toUpperCase() !== TRONIFY_PAY_ASSET.unit.code) {
    throw rejected(
      "payCoin",
      `Energy-rent order is priced in ${String(order.payCoinCode)}; only ${TRONIFY_PAY_ASSET.unit.code} payments can be verified`,
    );
  }

  const { contracts, rawData } = await decodePayment(order);
  if (contracts.length !== 1 || contracts[0]?.type !== "TriggerSmartContract") {
    const shape =
      contracts.length === 1 ? String(contracts[0]?.type) : `${contracts.length} contract(s)`;
    throw rejected(
      "shape",
      `Energy-rent payment must be a single USDT transfer, but the signed bytes carry ${shape}`,
    );
  }
  if (!isCanonicalTriggerSmartContractTx(order.transaction.raw_data_hex)) {
    throw rejected("encoding", "Energy-rent payment carries bytes the decoder does not read");
  }
  assertNoExtraFields(rawData, contracts[0]);

  const value = contracts[0].parameter?.value ?? {};
  assertSignedByPayer(value.owner_address, request);
  const calledContract = (value.contract_address ?? "").toLowerCase();
  if (calledContract !== decode58Check(TRONIFY_PAY_ASSET.assetReference).toLowerCase()) {
    throw rejected("contract", "Energy-rent payment calls a contract other than USDT");
  }
  if (value.call_value || value.call_token_value || value.token_id) {
    throw rejected(
      "callValue",
      "Energy-rent payment attaches TRX or TRC-10 value to the USDT call",
    );
  }

  const transfer = decodeStrictTrc20Transfer(value.data);
  if (!transfer) {
    throw rejected(
      "transferCall",
      "Energy-rent payment data is not a USDT transfer(address,uint256) call",
    );
  }
  const payee = transfer.to.toLowerCase();
  if (!limits.payees.has(payee)) {
    throw rejected("payee", "Energy-rent payment goes to an address Tronify does not list");
  }

  assertTransferAmount(transfer, order, limits.cap);
  return { expiresAt: assertPaymentWindow(rawData), payee, amount: transfer.amount };
}

const TRX_TRANSFER_TYPE_URL = "type.googleapis.com/protocol.TransferContract";
const REF_BLOCK_BYTES_HEX_LENGTH = 4;
const REF_BLOCK_HASH_HEX_LENGTH = 16;

function assertPlainTrxTransferFields(
  rawData: Record<string, unknown>,
  contract: DecodedContract,
): void {
  if (rawData.fee_limit !== undefined && rawData.fee_limit !== 0) {
    throw rejected(
      "feeLimit",
      `Energy-rent TRX payment carries fee_limit ${JSON.stringify(rawData.fee_limit)}`,
    );
  }
  if (contract.provider !== undefined || contract.ContractName !== undefined) {
    throw rejected("contractFields", "Energy-rent payment carries a contract provider or name");
  }
  const { ref_block_num, ref_block_bytes, ref_block_hash } = rawData;
  if (
    ref_block_num !== undefined ||
    typeof ref_block_bytes !== "string" ||
    ref_block_bytes.length !== REF_BLOCK_BYTES_HEX_LENGTH ||
    typeof ref_block_hash !== "string" ||
    ref_block_hash.length !== REF_BLOCK_HASH_HEX_LENGTH
  ) {
    throw rejected("reference", "Energy-rent payment carries a non-standard block reference");
  }
}

function assertTrxAmount(amount: unknown, order: EnergyRentOrder, cap: BigNumber): BigNumber {
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
    throw rejected("amount", `Energy-rent payment moves ${String(amount)} sun`);
  }
  const price = trxPriceInSun(order.payCoinAmt);
  if (!price?.isEqualTo(amount)) {
    throw rejected(
      "amount",
      `Energy-rent payment moves ${amount} sun, not the order's ${String(order.payCoinAmt)} TRX`,
    );
  }
  if (price.isGreaterThan(cap)) {
    throw rejected(
      "cap",
      `Energy-rent payment moves ${amount} sun, above the ${cap.toFixed()} cap`,
    );
  }
  return price;
}

// Paying an address that does not exist yet also charges the account-creation fee.
async function assertPayeeActive(
  logger: Logger,
  config: TronCoinConfig,
  payee: string,
): Promise<void> {
  const [account] = await fetchTronAccount(logger, config, encode58Check(payee));
  if (typeof account?.address !== "string" || account.address.toLowerCase() !== payee) {
    throw rejected("payeeInactive", "Energy-rent payment goes to an address not active on chain");
  }
}

async function assertSignableTrxPayment(
  logger: Logger,
  config: TronCoinConfig,
  request: EnergyRentRequest,
  order: EnergyRentOrder,
  limits: PaymentLimits,
): Promise<VerifiedPayment> {
  const { contracts, rawData } = await decodePayment(order);
  const contract = contracts[0];
  if (contracts.length !== 1 || contract?.type !== "TransferContract") {
    const shape =
      contracts.length === 1 ? String(contract?.type) : `${contracts.length} contract(s)`;
    throw rejected(
      "shape",
      `Energy-rent payment must be a single TRX transfer, but the signed bytes carry ${shape}`,
    );
  }
  if (contract.parameter?.type_url !== TRX_TRANSFER_TYPE_URL) {
    throw rejected(
      "typeUrl",
      `Energy-rent payment declares its transfer as ${String(contract.parameter?.type_url)}`,
    );
  }
  if (!isCanonicalTransferContractTx(order.transaction.raw_data_hex)) {
    throw rejected("encoding", "Energy-rent payment carries bytes the decoder does not read");
  }
  assertNoExtraFields(rawData, contract);
  assertPlainTrxTransferFields(rawData, contract);

  const value = contract.parameter.value ?? {};
  assertSignedByPayer(value.owner_address, request);
  const payee = (value.to_address ?? "").toLowerCase();
  if (!limits.payees.has(payee)) {
    throw rejected("payee", "Energy-rent payment goes to an address Tronify does not list");
  }
  const amount = assertTrxAmount(value.amount, order, limits.cap);

  const bandwidth = signedTxBandwidth(order.transaction.raw_data_hex);
  if (bandwidth > RENT_PAYMENT_SIZE.TRX) {
    throw rejected(
      "bandwidth",
      `Energy-rent payment uses ${bandwidth} bandwidth, above the ${RENT_PAYMENT_SIZE.TRX} priced`,
    );
  }

  await assertPayeeActive(logger, config, payee);

  const expiresAt = assertPaymentWindow(rawData);
  const timeLeft = expiresAt - Date.now();
  if (timeLeft < ENERGY_RENT_PAYMENT_MIN_TIME_LEFT_MS) {
    throw rejected(
      "expiration",
      `Energy-rent payment expires in ${timeLeft} ms, less than the ${ENERGY_RENT_PAYMENT_MIN_TIME_LEFT_MS} ms needed to sign and upload it`,
    );
  }
  return { expiresAt, payee, amount };
}

async function readChainHead(
  logger: Logger,
  config: TronCoinConfig,
): Promise<RentDeliveryTerms["orderedAt"]> {
  const { height, time } = await getLastBlock(logger, config);
  if (!time) throw new Error(`Block ${height} has no timestamp`);
  return { height, time: time.getTime() };
}

async function readEnergyOffered(
  logger: Logger,
  config: TronCoinConfig,
  request: EnergyRentRequest,
): Promise<bigint> {
  if (request.payCoin === "TRX") return request.rentedEnergy;
  const { energy } = await getEnergyProvider(config).getQuote(logger, config, request);
  return energy;
}

/** Paid in USDT, an order also delivers what its own payment uses. If Tronify's figure left that out,
 * the energy for the payment alone would later pass for the delivery. */
async function assertEnergyCoversPayment(
  logger: Logger,
  config: TronCoinConfig,
  request: EnergyRentRequest,
  energyOffered: bigint,
  payment: VerifiedPayment,
): Promise<void> {
  const paymentEnergy = await simulateTransferEnergy(logger, config, {
    owner: decode58Check(request.payerAddress),
    contract: decode58Check(TRONIFY_PAY_ASSET.assetReference),
    recipient: payment.payee,
    amount: payment.amount,
  });
  const needed = request.rentedEnergy + BigInt(Math.ceil(paymentEnergy));
  if (energyOffered < needed) {
    throw rejected(
      "energyOffered",
      `Tronify offers ${energyOffered} energy, below the ${needed} the payment and the transfer use`,
    );
  }
}

export async function craftEnergyRentTransaction(
  logger: Logger,
  config: TronCoinConfig,
  request: EnergyRentRequest,
): Promise<VerifiedEnergyRentOrder> {
  assertPayCoinEnabled(config, request.payCoin);
  // Read before ordering, so a missing payee list never leaves an order behind.
  const limits = {
    payees: tronifyPaymentAddresses(config),
    cap: maxRentBaseUnits(logger, config, request.payCoin),
  };
  let orderId: string | undefined;
  try {
    const approved = approvedCost(request);
    const provider = getEnergyProvider(config);
    const [orderedAt, energyOffered] = await Promise.all([
      readChainHead(logger, config),
      readEnergyOffered(logger, config, request),
    ]);
    const order = await provider.createOrder(logger, config, request);
    orderId = order.orderId;
    assertOrderWithinApprovedCost(approved, order, limits.cap);
    const payment =
      approved.payCoin === "TRX"
        ? await assertSignableTrxPayment(logger, config, request, order, limits)
        : await assertSignableUsdtPayment(request, order, limits);
    if (approved.payCoin === "USDT") {
      await assertEnergyCoversPayment(logger, config, request, energyOffered, payment);
    }
    return {
      ...order,
      paymentExpiresAt: payment.expiresAt,
      delivery: {
        orderedAt,
        expectedEnergy: energyOffered,
        rentalSeconds: provider.rentalSeconds(request),
        payment: {
          payCoin: approved.payCoin,
          payee: payment.payee,
          amount: BigInt(payment.amount.toFixed()),
        },
      },
    };
  } catch (error) {
    // Flags payments refused before signing; a failed Tronify call carries no rule.
    if (error instanceof TronifyApiError && error.rule) {
      logger("tron/energyRent", "rent payment rejected before signing", {
        rule: error.rule,
        orderId: orderId ?? error.orderId,
      });
    }
    throw error;
  }
}

export function broadcastEnergyRentTransaction(
  logger: Logger,
  config: TronCoinConfig,
  payment: { orderId: string; signedTransaction: EnergyRentSignedTransaction },
): Promise<void> {
  return getEnergyProvider(config).submitPayment(logger, config, payment);
}

/** `EnergyLimit − EnergyUsed`, clamped at 0. Delegated-in energy raises `EnergyLimit` (Stake 2.0). */
async function getOnChainEnergyAvailable(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
): Promise<BigNumber> {
  const info = await getTronAccountNetwork(logger, config, address);
  return BigNumber.maximum(0, info.energyLimit.minus(info.energyUsed));
}

/** Whether the receiver has the energy now, whatever order it came from. */
export async function isEnergyDeliveredOnChain(
  logger: Logger,
  config: TronCoinConfig,
  target: { receiverAddress: string; energyNeeded: bigint },
): Promise<boolean> {
  const available = await getOnChainEnergyAvailable(logger, config, target.receiverAddress);
  return available.gte(new BigNumber(target.energyNeeded.toString()));
}

import {
  addTronRentRecord,
  checkEligibility,
  myPayOrder,
  queryPreorderInfo,
  uploadHash,
} from "../../network/tronify";
import type {
  AddTronRentRecordData,
  QueryPreorderInfoData,
  TronifyEnergyOrderParams,
  TronifyOrderStatus,
} from "../../network/tronify/types";
import type { TronCoinConfig } from "../../config";
import { TronifyApiError } from "../../types/errors";
import type { RentPayCoin } from "../constants";
import { tronTxIdFromRawDataHex } from "../utils";
import { assertPayCoinEnabled, assertRentPaymentVerifiable } from "./paymentPolicy";
import type { EnergyProvider, EnergyRentQuote, EnergyRentRequest, EnergyRentStatus } from "./types";

type TronifyDuration = Pick<TronifyEnergyOrderParams, "pledgeDay" | "pledgeHour" | "pledgeMinute">;

/** Round a desired duration up to the nearest fastTrade window Tronify sells. */
function toTronifyDuration(seconds: number): TronifyDuration {
  if (seconds <= 10 * 60) return { pledgeDay: "0", pledgeHour: "0", pledgeMinute: "10" };
  if (seconds <= 60 * 60) return { pledgeDay: "0", pledgeHour: "1", pledgeMinute: "0" };
  if (seconds <= 3 * 60 * 60) return { pledgeDay: "0", pledgeHour: "3", pledgeMinute: "0" };
  const days = Math.min(30, Math.max(1, Math.ceil(seconds / 86_400)));
  return { pledgeDay: String(days), pledgeHour: "0", pledgeMinute: "0" };
}

function durationToSeconds({ pledgeDay, pledgeHour, pledgeMinute }: TronifyDuration): number {
  return Number(pledgeDay) * 86_400 + Number(pledgeHour) * 3_600 + Number(pledgeMinute) * 60;
}

// [assumption] Mapping of Tronify's purchase-order lifecycle onto our status; to be confirmed
// with Tronify (reconciliation Q7). `wait_sale` means the payment landed and the order is
// waiting to be filled by a seller, i.e. energy not yet delegated.
const ORDER_STATUS: Record<TronifyOrderStatus, EnergyRentStatus> = {
  wait_deposit_send: "pending",
  wait_sale: "paid",
  complete: "delivered",
  timeout: "failed",
};

/** Any value other than "0" (completed) or "1" (active) makes Tronify return every order. */
const ALL_ORDERS = "2";

// A just-created order is among the most recent, so a single page suffices in practice.
const ORDER_LOOKUP_PAGE_SIZE = 50;

// Fails here on a partial/unsignable order (from unvalidated provider data) so it surfaces as a
// retryable craft failure rather than reaching the device or submitting an undefined hash.
function assertSignableOrder(data: AddTronRentRecordData): void {
  const tx = data.transaction;
  const validHex =
    typeof tx?.raw_data_hex === "string" && /^([0-9a-fA-F]{2})+$/.test(tx.raw_data_hex);
  // A Tron txID is sha256(raw_data): verify it against that hash rather than accept any non-empty
  // string, or a mismatched txID reaches the device with a wrong reservation key (`fromHash`).
  const validTxId =
    validHex &&
    typeof tx?.txID === "string" &&
    tx.txID.toLowerCase() === tronTxIdFromRawDataHex(tx.raw_data_hex);
  const validRawData = typeof tx?.raw_data === "object" && tx.raw_data !== null;
  if (
    typeof data.orderId !== "string" ||
    data.orderId.length === 0 ||
    !validHex ||
    !validTxId ||
    !validRawData
  ) {
    throw new TronifyApiError(
      "Tronify returned an energy-rent order missing a signable transaction",
      {
        rule: "signableOrder",
        orderId: typeof data.orderId === "string" ? data.orderId : undefined,
      },
    );
  }
}

function toOrderParams(
  config: TronCoinConfig,
  request: EnergyRentRequest,
): TronifyEnergyOrderParams {
  assertPayCoinEnabled(config, request.payCoin);
  return {
    fromAddress: request.payerAddress,
    pledgeAddress: request.receiverAddress,
    pledgeNum: Number(request.rentedEnergy),
    ...(request.payCoin === "USDT"
      ? { extraTrxNum: request.extraTrx ? String(request.extraTrx) : "0" }
      : {}),
    ...toTronifyDuration(request.durationSeconds),
  };
}

function priceOf(
  data: QueryPreorderInfoData | AddTronRentRecordData,
  payCoin: RentPayCoin,
): Pick<EnergyRentQuote, "payCoinCode" | "payCoinAmt"> {
  if (payCoin === "USDT") return { payCoinCode: data.payCoinCode, payCoinAmt: data.payCoinAmt };
  return { payCoinCode: data.payCoinCode || "TRX", payCoinAmt: data.pledgeTrxNum };
}

export const tronifyProvider: EnergyProvider = {
  id: "tronify",

  async getQuote(logger, config, request) {
    const params = toOrderParams(config, request);
    const data = await queryPreorderInfo(logger, config, params);
    return {
      energy: BigInt(data.pledgeNum),
      durationSeconds: durationToSeconds(params),
      ...priceOf(data, request.payCoin),
      fees: {
        energy: data.purchaseEnergyFee,
        trx: data.purchaseTRXFee,
        bandwidth: data.purchaseBandwidthFee,
        activateAccount: data.activeAccountFee,
      },
    };
  },

  async createOrder(logger, config, request) {
    const params = toOrderParams(config, request);
    assertRentPaymentVerifiable(request.payCoin);
    const data = await addTronRentRecord(logger, config, params);
    assertSignableOrder(data);
    const { payCoinCode, payCoinAmt } = priceOf(data, request.payCoin);
    if (!payCoinCode || !payCoinAmt) {
      throw new TronifyApiError("Tronify returned an energy-rent order without a price", {
        rule: "payCoin",
        orderId: data.orderId,
      });
    }
    return { orderId: data.orderId, transaction: data.transaction, payCoinCode, payCoinAmt };
  },

  async submitPayment(logger, config, { orderId, signedTransaction }) {
    await uploadHash(logger, config, {
      orderId,
      fromHash: signedTransaction.txID,
      signedData: signedTransaction,
    });
  },

  async getOrderStatus(logger, config, { orderId, payerAddress }) {
    // `mypayorder` has no orderId filter, so we page through the payer's orders and match.
    const { data } = await myPayOrder(logger, config, {
      fromAddress: payerAddress,
      orderType: ALL_ORDERS,
      page: 1,
      pageSize: ORDER_LOOKUP_PAGE_SIZE,
    });

    const order = data.find(entry => entry.orderId === orderId);
    return order ? (ORDER_STATUS[order.orderStatus] ?? "unknown") : "unknown";
  },

  checkEligibility,
};

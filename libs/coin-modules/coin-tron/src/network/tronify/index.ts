import type { Logger } from "@ledgerhq/coin-module-framework/config";
import network from "@ledgerhq/live-network";
import type { TronCoinConfig, TronifyProviderConfig } from "../../config";
import { EnergyRentProviderNotConfigured, TronifyApiError } from "../../types/errors";
import type {
  AddTronRentRecordData,
  QueryPreorderInfoData,
  TradeInfoData,
  TradeInfoRequest,
  TronifyEligibility,
  TronifyEligibilityData,
  TronifyEnergyOrderParams,
  TronifyResponse,
  UploadHashData,
  UploadHashRequest,
} from "./types";

const TRONIFY_SUCCESS = 100;
const TRONIFY_UNKNOWN_ORDER = 105;

const ENERGY_ORDER_DEFAULTS = {
  orderType: "ENERGY",
  tradeType: "fastTrade",
} as const;

/** The single "Tronify is actually configured" accessor — also the gate `getEnergyProvider` uses
 * before opening raw-signing (craftRawTransaction). Requires url/sourceFlag, not mere presence. */
export function getTronifyConfig(config: TronCoinConfig): TronifyProviderConfig {
  const tronify = config.energyRent?.tronify;
  // Remote coin-config arrives as untyped JSON at runtime, so the string types aren't guaranteed.
  if (
    typeof tronify?.url !== "string" ||
    tronify.url.trim().length === 0 ||
    typeof tronify.sourceFlag !== "string" ||
    tronify.sourceFlag.trim().length === 0
  ) {
    throw new EnergyRentProviderNotConfigured(
      "Tronify provider url/sourceFlag is missing in coin-config",
    );
  }
  return tronify;
}

function safeResCode(resCode: unknown): number | undefined {
  return typeof resCode === "number" && Number.isFinite(resCode) ? resCode : undefined;
}

async function post<Body extends object, Data>(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: string,
  body: Body,
  { timeout, redactMessage }: { timeout?: number; redactMessage?: boolean } = {},
): Promise<Data> {
  const { url } = getTronifyConfig(config);
  const { data } = await network<TronifyResponse<Data>, Body>({
    method: "POST",
    url: `${url}/api/tronRent/${endpoint}`,
    data: body,
    ...(timeout === undefined ? {} : { timeout }),
  });

  if (data.resCode !== TRONIFY_SUCCESS) {
    // The eligibility answer may name the user's country, in resMsg or in an unvalidated resCode.
    if (redactMessage) {
      const resCode = safeResCode(data.resCode);
      const message = ["Tronify error", resCode].join(" ").trim();
      const resCodeField = resCode === undefined ? {} : { resCode };
      logger("tronify-error", message, { endpoint, ...resCodeField });
      throw new TronifyApiError(message, resCodeField);
    }
    logger("tronify-error", data.resMsg, { endpoint, resCode: data.resCode });
    throw new TronifyApiError(data.resMsg, { resCode: data.resCode });
  }

  return data.data;
}

/** Only a numeric HTTP status and an errno-style code: the server's text never leaves with them. */
function safeTransportFields(error: unknown): { status?: number; code?: string } {
  const { status, code } = (error ?? {}) as { status?: unknown; code?: unknown };
  return {
    ...(typeof status === "number" ? { status } : {}),
    ...(typeof code === "string" && /^E[A-Z0-9_]+$/.test(code) ? { code } : {}),
  };
}

const ELIGIBILITY_CONTRACT = {
  endpoint: "checkEligibility",
  timeoutMs: 5_000,
  requestBody: (sourceFlag: string) => ({ sourceFlag }),
  toEligibility(data: Partial<TronifyEligibilityData> | null | undefined): TronifyEligibility {
    const blocked = data?.blocked;
    if (blocked === true) return "blocked";
    if (blocked === false) return "allowed";
    throw new TronifyApiError("Tronify returned an unreadable eligibility answer", {
      rule: "eligibilityAnswer",
    });
  },
} as const;

// The request timeout only bounds socket idleness; live-network cannot cancel, so a late result is dropped.
function withDeadline<T>(call: Promise<T>, ms: number, message: string, rule: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TronifyApiError(message, { rule })), ms);
  });
  return Promise.race([call, deadline]).finally(() => clearTimeout(timer));
}

/** Leaves a payment Tronify hasn't confirmed to the chain, like any other upload error: by then the
 * order's last 30 s before payment expiry, when the flow stops submitting, are over. */
export const UPLOAD_HASH_TIMEOUT_MS = 30_000;

/** A delivery check that can't read the order counts it as unreadable and reads it on a later
 * poll, every 3 s. */
export const TRADE_INFO_TIMEOUT_MS = 10_000;

function postWithDeadline<Body extends object, Data>(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: string,
  body: Body,
  timeout: number,
): Promise<Data> {
  return withDeadline(
    post<Body, Data>(logger, config, endpoint, body, { timeout }),
    timeout,
    `Tronify ${endpoint} timed out`,
    "requestDeadline",
  );
}

/** Asks Tronify whether it serves the calling user. Any failure rejects, never reads as `allowed`. */
export async function checkEligibility(
  logger: Logger,
  config: TronCoinConfig,
): Promise<TronifyEligibility> {
  const { sourceFlag } = getTronifyConfig(config);
  const data = await withDeadline(
    post<object, Partial<TronifyEligibilityData> | null | undefined>(
      logger,
      config,
      ELIGIBILITY_CONTRACT.endpoint,
      ELIGIBILITY_CONTRACT.requestBody(sourceFlag),
      { timeout: ELIGIBILITY_CONTRACT.timeoutMs, redactMessage: true },
    ),
    ELIGIBILITY_CONTRACT.timeoutMs,
    "Tronify eligibility check timed out",
    "eligibilityDeadline",
  ).catch((error: unknown) => {
    if (error instanceof TronifyApiError) throw error;
    throw new TronifyApiError("Tronify eligibility request failed", {
      rule: "eligibilityTransport",
      ...safeTransportFields(error),
    });
  });
  return ELIGIBILITY_CONTRACT.toEligibility(data);
}

/** Query a price quote for an energy rental. No order is created. */
export async function queryPreorderInfo(
  logger: Logger,
  config: TronCoinConfig,
  params: TronifyEnergyOrderParams,
): Promise<QueryPreorderInfoData> {
  const { sourceFlag } = getTronifyConfig(config);
  return post(logger, config, "queryPreorderInfo", {
    ...ENERGY_ORDER_DEFAULTS,
    ...params,
    sourceFlag,
  });
}

/** Create an energy-rent order; returns the order id and an unsigned payment transaction. */
export async function addTronRentRecord(
  logger: Logger,
  config: TronCoinConfig,
  params: TronifyEnergyOrderParams,
): Promise<AddTronRentRecordData> {
  const { sourceFlag } = getTronifyConfig(config);
  return post(logger, config, "addTronRentRecord", {
    ...ENERGY_ORDER_DEFAULTS,
    ...params,
    sourceFlag,
  });
}

/** Submit the signed (not broadcast) payment; Tronify broadcasts it and delegates energy. */
export async function uploadHash(
  logger: Logger,
  config: TronCoinConfig,
  request: UploadHashRequest,
): Promise<UploadHashData> {
  return postWithDeadline(logger, config, "uploadHash", request, UPLOAD_HASH_TIMEOUT_MS);
}

/** One order by id, or undefined when Tronify doesn't know it. */
export async function tradeInfo(
  logger: Logger,
  config: TronCoinConfig,
  request: TradeInfoRequest,
): Promise<TradeInfoData | undefined> {
  try {
    const order = await postWithDeadline<TradeInfoRequest, Partial<TradeInfoData> | null>(
      logger,
      config,
      "tradeInfo",
      request,
      TRADE_INFO_TIMEOUT_MS,
    );
    return order?.orderId === request.orderId ? (order as TradeInfoData) : undefined;
  } catch (error) {
    if (error instanceof TronifyApiError && error.resCode === TRONIFY_UNKNOWN_ORDER)
      return undefined;
    throw error;
  }
}

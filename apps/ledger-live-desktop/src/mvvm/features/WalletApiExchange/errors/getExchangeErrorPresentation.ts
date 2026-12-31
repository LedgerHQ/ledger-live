import type { TFunction } from "i18next";
import get from "lodash/get";
import random from "lodash/random";
import times from "lodash/times";
import { CompleteExchangeError } from "@ledgerhq/live-common/exchange/error";

function readString(value: unknown, path: string): string | undefined {
  const field: unknown = get(value, path);
  return typeof field === "string" && field ? field : undefined;
}

function resolveCopy(key: string | undefined, t: TFunction) {
  switch (key) {
    case "WRONG_OR_EXPIRED_RATE_ID":
    case "SwapRateExpiredError":
      return {
        title: t("errors.SwapRateExpiredError.title"),
        description: t("errors.SwapRateExpiredError.description"),
      };
    case "TRANSACTION_CANNOT_BE_CREATED":
    case "TransactionCannotBeCreated":
      return {
        title: t("errors.TransactionCannotBeCreated.title"),
        description: t("errors.TransactionCannotBeCreated.description", {
          randomCode: times(4, () => random(35).toString(36))
            .join("")
            .toUpperCase(),
        }),
      };
    case "SWAP_QUOTE_LOW_LIQUIDITY":
    case "SwapQuoteLowLiquidity":
      return {
        title: t("errors.SwapQuoteLowLiquidity.title"),
        description: t("errors.SwapQuoteLowLiquidity.description"),
      };
    case "WrongDeviceForAccount":
    case "WrongDeviceForAccountPayout":
    case "WrongDeviceForAccountRefund":
    case "DisconnectedDevice":
    case "DisconnectedDeviceDuringOperation":
    case "NetworkError":
    case "NetworkDown":
    case "MissingSwapPayloadParamaters":
    case "NotEnoughBalance":
      return { title: t(`errors.${key}.title`), description: t(`errors.${key}.description`) };
    case "NotEnoughFunds":
      return {
        title: t("errors.NotEnoughBalance.title"),
        description: t("errors.NotEnoughBalance.description"),
      };
    case "wrongTransactionId":
    case "invalidAddress":
      return { title: t(`walletApiExchange.error.${key}`) };
    case "incorrectCommandData":
    case "deserializationFailed":
      return { title: t("walletApiExchange.error.invalidPayload") };
    case "signVerificationFail":
    case "signatureVerificationFail":
      return { title: t("walletApiExchange.error.signature") };
    case "DisabledTransactionBroadcastError":
      return { title: t("walletApiExchange.error.disabledBroadcast") };
    default:
      return undefined;
  }
}

export function getExchangeErrorPresentation(error: Error, t: TFunction) {
  const cause: unknown = get(error, "cause.cause") ?? error.cause;
  const messageKey =
    readString(cause, "response.data.error.messageKey") ?? readString(cause, "messageKey");
  const title = readString(error, "title") ?? readString(cause, "title");
  const swapCode = readString(error.cause, "swapCode") ?? readString(cause, "swapCode");
  const correlationId =
    readString(error.cause, "correlationId") ?? readString(cause, "correlationId");
  const copy =
    resolveCopy(messageKey, t) ??
    resolveCopy(title, t) ??
    resolveCopy(error.name, t) ??
    resolveCopy(readString(cause, "name"), t);
  const fallback = swapCode ? "swap2.webviewErrorDrawer" : "errors.SwapGenericAPIError";

  return {
    title: copy?.title ?? t(`${fallback}.title`),
    description:
      copy?.description ?? t(copy ? "errors.generic.description" : `${fallback}.description`),
    swapCode,
    correlationId,
    tracking:
      error instanceof CompleteExchangeError ? { step: error.step, title: error.title } : {},
  };
}

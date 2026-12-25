import type * as ApiSwap from "@domain/api-swap";
import type { TransactionStatusValue } from "@ledgerhq/wallet-api-exchange-module";
import type { ResponseDataAll } from "./api/v5/fetchCurrencyAll";
import type { ResponseData as ResponseDataFrom } from "./api/v5/fetchCurrencyFrom";
import type { ResponseData as ResponseDataTo } from "./api/v5/fetchCurrencyTo";
import type * as LiveCommon from "./types";

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

const typeMatches: Record<string, true> = {
  TransactionStatusValue: true satisfies Equals<
    ApiSwap.TransactionStatusValue,
    TransactionStatusValue
  >,
  TradeMethod: true satisfies Equals<ApiSwap.TradeMethod, LiveCommon.TradeMethod>,
  SwapCurrenciesResponseFrom: true satisfies Equals<
    ApiSwap.SwapCurrenciesResponse,
    ResponseDataFrom
  >,
  SwapCurrenciesResponseTo: true satisfies Equals<ApiSwap.SwapCurrenciesResponse, ResponseDataTo>,
  SwapCurrenciesAllResponse: true satisfies Equals<
    ApiSwap.SwapCurrenciesAllResponse,
    ResponseDataAll
  >,
  SwapStatusRequest: true satisfies Equals<ApiSwap.SwapStatusRequest, LiveCommon.SwapStatusRequest>,
  SwapStatus: true satisfies Equals<ApiSwap.SwapStatus, LiveCommon.SwapStatus>,
  SwapFeatureFlags: true satisfies Equals<ApiSwap.SwapFeatureFlags, LiveCommon.FeatureFlags>,
  SwapStateAcceptedRequest: true satisfies Equals<
    ApiSwap.SwapStateAcceptedRequest,
    LiveCommon.SwapStateAcceptedRequest
  >,
  SwapStateCancelledRequest: true satisfies Equals<
    ApiSwap.SwapStateCancelledRequest,
    LiveCommon.SwapStateCancelledRequest
  >,
  PostSwapAccepted: true satisfies Equals<ApiSwap.PostSwapAccepted, LiveCommon.PostSwapAccepted>,
  PostSwapCancelled: true satisfies Equals<ApiSwap.PostSwapCancelled, LiveCommon.PostSwapCancelled>,
  GetMultipleStatus: true satisfies Equals<ApiSwap.GetMultipleStatus, LiveCommon.GetMultipleStatus>,
  SwapPayloadRequestData: true satisfies Equals<
    ApiSwap.SwapPayloadRequestData,
    LiveCommon.SwapPayloadRequestData
  >,
  SwapPayloadResponse: true satisfies Equals<
    ApiSwap.SwapPayloadResponse,
    LiveCommon.SwapPayloadResponse
  >,
};

describe("@domain/api-swap types", () => {
  it.each(Object.entries(typeMatches))(
    "%s compiles only when the types match",
    (_typeName, matches) => {
      expect(matches).toBe(true);
    },
  );
});

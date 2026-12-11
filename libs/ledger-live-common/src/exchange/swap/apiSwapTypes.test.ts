import type {
  TradeMethod as ApiSwapTradeMethod,
  TransactionStatusValue as ApiSwapTransactionStatusValue,
} from "@domain/api-swap";
import type { TransactionStatusValue } from "@ledgerhq/wallet-api-exchange-module";
import type { TradeMethod } from "./types";

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

const transactionStatusValueMatches: Equals<ApiSwapTransactionStatusValue, TransactionStatusValue> =
  true;

const tradeMethodMatches: Equals<ApiSwapTradeMethod, TradeMethod> = true;

describe("@domain/api-swap types", () => {
  it("declares the same TransactionStatusValue as the exchange module", () => {
    expect(transactionStatusValueMatches).toBe(true);
  });

  it("declares the same TradeMethod as live-common", () => {
    expect(tradeMethodMatches).toBe(true);
  });
});

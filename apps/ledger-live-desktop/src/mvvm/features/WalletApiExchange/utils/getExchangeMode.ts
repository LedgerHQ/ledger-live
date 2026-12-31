import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";

export function getExchangeMode(exchangeType: number): "swap" | "sell" | "fund" {
  if (exchangeType === ExchangeType.SWAP || exchangeType === ExchangeType.SWAP_NG) return "swap";
  if (exchangeType === ExchangeType.SELL || exchangeType === ExchangeType.SELL_NG) return "sell";
  return "fund";
}

import { ReceiveMemoSchema, type ReceiveAddress } from "@domain/entity-account-receive";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { getSendDescriptor } from "../bridge/descriptor/registry";

export function getReceiveMemo(currency: CryptoCurrency, address: string) {
  const input = getSendDescriptor(currency)?.inputs.memo;
  if (!input || !(input.appliesToRecipient?.(address) ?? true)) return undefined;
  const memo = ReceiveMemoSchema.safeParse({ type: input.type });
  return memo.success ? memo.data : undefined;
}

export function withReceiveMemo<T extends ReceiveAddress>(currency: CryptoCurrency, receive: T): T {
  const memo = getReceiveMemo(currency, receive.address);
  return memo ? { ...receive, memo } : receive;
}

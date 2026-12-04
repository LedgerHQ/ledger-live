import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { ReceiveMemoSchema, type ReceiveAddress } from "@domain/entity-account-receive";
import { getSendDescriptor } from "../bridge/descriptor/registry";

/** `address` with the memo a sender can attach to it, as the coin's send descriptor declares it. */
export function withMemo<T extends ReceiveAddress>(currency: CryptoCurrency, address: T): T {
  const input = getSendDescriptor(currency)?.inputs.memo;
  if (!input || !(input.appliesToRecipient?.(address.address) ?? true)) return address;
  // A `number` input is no memo kind a sender is told about.
  const memo = ReceiveMemoSchema.safeParse({ type: input.type });
  return memo.success ? { ...address, memo: memo.data } : address;
}

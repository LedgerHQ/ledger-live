type Message = { "@type": string } & Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstSigner(message: Message | undefined): string | undefined {
  if (!message) return undefined;
  const owner =
    message["@type"].startsWith("/babylon.epoching.") && isRecord(message.msg)
      ? message.msg
      : message;
  const signer = owner.from_address ?? owner.delegator_address ?? owner.sender;
  return typeof signer === "string" ? signer : undefined;
}

/**
 * The address that pays a transaction's fees: the fee granter, else the explicit fee payer, else the signer of
 * the first message. `getBlock` and `listOperations` share it, since a transaction's `feesPayer` must not depend
 * on which endpoint returns it.
 */
export function feesPayerOf(
  fee: { granter?: string; payer?: string } | undefined,
  firstMessage: Message | undefined,
): string | undefined {
  return fee?.granter || fee?.payer || firstSigner(firstMessage);
}

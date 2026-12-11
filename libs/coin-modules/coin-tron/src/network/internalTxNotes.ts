/**
 * The notes of the internal transactions that move value between accounts. TVM freeze, delegate,
 * vote and withdraw operations are internal transactions too, but their value is staked, delegated
 * or withdrawn rather than sent to the address they name.
 * @see https://github.com/tronprotocol/java-tron/blob/71654e1700b56712815d922e781538d18a648953/chainbase/src/main/java/org/tron/core/capsule/utils/TransactionUtil.java#L127-L139
 */
const VALUE_TRANSFER_NOTES = new Set(["call", "create", "suicide"]);

export const isValueTransferNote = (note: string | undefined): boolean =>
  VALUE_TRANSFER_NOTES.has(note ?? "");

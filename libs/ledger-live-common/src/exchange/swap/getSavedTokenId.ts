import type { SwapOperation } from "@ledgerhq/types-live";

/** Older swaps hold their receiving account id, which must never reach the CAL, as `tokenId`. */
export const getSavedTokenId = ({
  tokenId,
  receiverAccountId,
}: Pick<SwapOperation, "tokenId" | "receiverAccountId">): string | undefined =>
  tokenId === receiverAccountId ? undefined : tokenId;

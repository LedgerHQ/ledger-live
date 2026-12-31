import type { InputDescriptor } from "../../../bridge/descriptor/types";
import { COSMOS_MAX_MEMO_LENGTH } from "@ledgerhq/coin-cosmos/constants";

export const memo: InputDescriptor = {
  type: "text",
  maxLength: COSMOS_MAX_MEMO_LENGTH,
};

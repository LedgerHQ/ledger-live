import type { InputDescriptor } from "../../../bridge/descriptor/types";
import { ALGORAND_MAX_MEMO_SIZE } from "@ledgerhq/coin-algorand/logic/validateMemo";

export const memo: InputDescriptor = {
  type: "text",
  maxLength: ALGORAND_MAX_MEMO_SIZE,
};

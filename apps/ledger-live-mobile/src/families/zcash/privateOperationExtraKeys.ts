import type { ZcashOperationExtra } from "@ledgerhq/coin-zcash/types";
import type { PrivateOperationExtraKeys } from "LLM/utils/familyAccountSlots";

const zcashPrivateOperationExtraKeys = [
  "memo",
  "zcashPrivate",
  "zcashShielded",
  "shieldedNullifiers",
] as const satisfies ReadonlyArray<keyof ZcashOperationExtra>;

export default zcashPrivateOperationExtraKeys satisfies PrivateOperationExtraKeys;

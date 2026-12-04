import { isFrozenToken } from "@ledgerhq/live-common/families/xrp/tokens";
import type { IsTransferDisabled } from "LLM/utils/familyAccountSlots";

const isTransferDisabled: IsTransferDisabled = isFrozenToken;

export default isTransferDisabled;

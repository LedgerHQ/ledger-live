import { isFrozenToken } from "@ledgerhq/live-common/families/xrp/tokens";
import type { IsTransferDisabled } from "~/utils/isTransferDisabled";

const isTransferDisabled: IsTransferDisabled = isFrozenToken;

export default isTransferDisabled;

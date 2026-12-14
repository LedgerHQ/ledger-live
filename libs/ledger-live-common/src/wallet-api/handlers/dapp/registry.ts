import type { DappProviders } from "../../../platform/types";
import { onEvmDappMessage } from "./evm/onEvmDappMessage";
import type { DappMessageHandler } from "./types";

export const dappHandlerRegistry: Partial<Record<DappProviders, DappMessageHandler>> = {
  evm: onEvmDappMessage,
};

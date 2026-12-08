import type { DappNetwork } from "../../../logic/dapp/evm/types";
import type { DappMessageContext } from "../types";

export interface EvmDappMessageContext extends DappMessageContext {
  currentNetwork: DappNetwork;
}

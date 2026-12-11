import { errors, rejectedError } from "../errors";
import type { DappMessageContext, JsonRpcRequestMessage } from "../types";
import { handleEthChainId } from "./ethChainId";
import { handleEthAccounts } from "./ethAccounts";
import { handleWalletSwitchEthereumChain } from "./walletSwitchEthereumChain";
import { handleEthSendTransaction } from "./ethSendTransaction";
import { handlePersonalSign } from "./personalSign";
import { handleEthSignTypedData } from "./ethSignTypedData";
import { handleRpcPassthrough } from "./rpcPassthrough";
import type { EvmDappMessageContext } from "./types";

function isJsonRpc2Request(data: unknown): data is JsonRpcRequestMessage {
  return typeof data === "object" && data !== null && "jsonrpc" in data && data.jsonrpc === "2.0";
}

export async function onEvmDappMessage(context: DappMessageContext, data: unknown): Promise<void> {
  if (!isJsonRpc2Request(data)) {
    console.error("Request is not a jsonrpc 2.0: ", data);
    return;
  }

  const { currentNetwork, postMessage } = context;

  if (!currentNetwork) {
    console.error("No network selected: ", data);
    postMessage(
      JSON.stringify({
        id: data.id,
        jsonrpc: "2.0",
        error: rejectedError(errors.InternalError, "No network selected"),
      }),
    );
    return;
  }

  const evmContext: EvmDappMessageContext = {
    ...context,
    currentNetwork,
  };

  switch (data.method) {
    case "eth_chainId": {
      handleEthChainId(evmContext, data);
      break;
    }
    case "eth_requestAccounts":
    // eslint-disable-next-line no-fallthrough
    case "enable":
    // eslint-disable-next-line no-fallthrough
    case "eth_accounts": {
      handleEthAccounts(evmContext, data);
      break;
    }

    case "wallet_switchEthereumChain": {
      await handleWalletSwitchEthereumChain(evmContext, data);
      break;
    }

    case "eth_sendTransaction": {
      await handleEthSendTransaction(evmContext, data);
      break;
    }

    case "personal_sign": {
      await handlePersonalSign(evmContext, data);
      break;
    }

    case /eth_signTypedData(_v.)?$/.exec(data.method)?.input: {
      await handleEthSignTypedData(evmContext, data);
      break;
    }

    default: {
      handleRpcPassthrough(evmContext, data);
      break;
    }
  }
}

import { getDappNetworksForProvider } from "../../../../platform/dapp";
import { dappSwitchEthereumChainLogic } from "../../../logic/dapp/evm/switchEthereumChain";
import { errors, rejectedError } from "../errors";
import type { JsonRpcRequestMessage } from "../types";
import type { EvmDappMessageContext } from "./types";

// https://github.com/ethereum/EIPs/blob/master/EIPS/eip-3326.md
export async function handleWalletSwitchEthereumChain(
  {
    manifest,
    postMessage,
    uiHook,
    setCurrentAccount,
    setCurrentAccountHist,
  }: EvmDappMessageContext,
  data: JsonRpcRequestMessage,
): Promise<void> {
  const chainId = data.params?.[0]?.chainId;

  // Check chainId is valid hex string
  const decimalChainId = typeof chainId === "string" ? Number.parseInt(chainId, 16) : Number.NaN;

  if (Number.isNaN(decimalChainId)) {
    postMessage(
      JSON.stringify({
        id: data.id,
        jsonrpc: "2.0",
        error: rejectedError(errors.InvalidParams, "Invalid chainId"),
      }),
    );
    return;
  }

  // Check chain ID is known to the wallet
  const requestedCurrency = getDappNetworksForProvider(manifest, "evm")?.find(
    n => n.chainID === decimalChainId,
  );

  if (!requestedCurrency) {
    postMessage(
      JSON.stringify({
        id: data.id,
        jsonrpc: "2.0",
        error: rejectedError(errors.InvalidParams, `Chain ID ${chainId} is not supported`),
      }),
    );
    return;
  }

  try {
    await dappSwitchEthereumChainLogic(
      { manifest, setCurrentAccount, setCurrentAccountHist },
      requestedCurrency,
      ({ currencyIds, areCurrenciesFiltered, onSuccess, onCancel }) =>
        uiHook["account.request"]({ currencyIds, areCurrenciesFiltered, onSuccess, onCancel }),
    );
    postMessage(
      JSON.stringify({
        id: data.id,
        jsonrpc: "2.0",
        result: null,
      }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    postMessage(
      JSON.stringify({
        id: data.id,
        jsonrpc: "2.0",
        error: rejectedError(errors.UserRejected, `error switching chain: ${message}`),
      }),
    );
  }
}

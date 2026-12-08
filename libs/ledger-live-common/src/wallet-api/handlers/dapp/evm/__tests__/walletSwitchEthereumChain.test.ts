import { handleWalletSwitchEthereumChain } from "../walletSwitchEthereumChain";
import type { JsonRpcRequestMessage } from "../../types";
import type { EvmDappMessageContext } from "../types";

jest.mock("../../../../logic/dapp/evm/switchEthereumChain", () => ({
  dappSwitchEthereumChainLogic: jest.fn(),
}));

const { dappSwitchEthereumChainLogic } = jest.requireMock(
  "../../../../logic/dapp/evm/switchEthereumChain",
);

function buildContext(postMessage: jest.Mock): EvmDappMessageContext {
  return {
    manifest: {
      id: "dapp-1",
      dapp: { provider: "evm", networks: [{ currency: "ethereum", chainID: 1 }] },
    },
    postMessage,
    uiHook: { "account.request": jest.fn() },
    setCurrentAccount: jest.fn(),
    setCurrentAccountHist: jest.fn(),
  } as unknown as EvmDappMessageContext;
}

function switchTo(chainId: string, id = 1): JsonRpcRequestMessage {
  return { jsonrpc: "2.0", method: "wallet_switchEthereumChain", params: [{ chainId }], id };
}

describe("handleWalletSwitchEthereumChain", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ["missing params", undefined],
    ["a non-string chainId", [{ chainId: 1 }]],
  ])("rejects %s with InvalidParams", async (_, params) => {
    const postMessage = jest.fn();

    await handleWalletSwitchEthereumChain(buildContext(postMessage), {
      jsonrpc: "2.0",
      method: "wallet_switchEthereumChain",
      params,
      id: 7,
    });

    expect(dappSwitchEthereumChainLogic).not.toHaveBeenCalled();
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({
        id: 7,
        jsonrpc: "2.0",
        error: {
          code: -32602,
          message: "Invalid chainId",
          data: { code: -32602, message: "Invalid chainId" },
        },
      }),
    );
  });

  it("rejects a non-hex chainId with InvalidParams", async () => {
    const postMessage = jest.fn();

    await handleWalletSwitchEthereumChain(buildContext(postMessage), switchTo("nonsense", 2));

    expect(dappSwitchEthereumChainLogic).not.toHaveBeenCalled();
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({
        id: 2,
        jsonrpc: "2.0",
        error: {
          code: -32602,
          message: "Invalid chainId",
          data: { code: -32602, message: "Invalid chainId" },
        },
      }),
    );
  });

  it("rejects an unknown chainId with InvalidParams", async () => {
    const postMessage = jest.fn();

    // 0x5 = 5, not present in the manifest networks
    await handleWalletSwitchEthereumChain(buildContext(postMessage), switchTo("0x5", 3));

    expect(dappSwitchEthereumChainLogic).not.toHaveBeenCalled();
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({
        id: 3,
        jsonrpc: "2.0",
        error: {
          code: -32602,
          message: "Chain ID 0x5 is not supported",
          data: { code: -32602, message: "Chain ID 0x5 is not supported" },
        },
      }),
    );
  });

  it("rejects when the manifest dapp provider is not evm", async () => {
    const postMessage = jest.fn();
    const context = {
      ...buildContext(postMessage),
      manifest: {
        id: "dapp-sol",
        dapp: { provider: "solana", networks: [{ currency: "solana" }] },
      },
    } as unknown as EvmDappMessageContext;

    await handleWalletSwitchEthereumChain(context, switchTo("0x1", 6));

    expect(dappSwitchEthereumChainLogic).not.toHaveBeenCalled();
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({
        id: 6,
        jsonrpc: "2.0",
        error: {
          code: -32602,
          message: "Chain ID 0x1 is not supported",
          data: { code: -32602, message: "Chain ID 0x1 is not supported" },
        },
      }),
    );
  });

  it("resolves with null when the switch succeeds", async () => {
    dappSwitchEthereumChainLogic.mockResolvedValue(undefined);
    const postMessage = jest.fn();

    await handleWalletSwitchEthereumChain(buildContext(postMessage), switchTo("0x1", 4));

    expect(dappSwitchEthereumChainLogic).toHaveBeenCalledWith(
      expect.any(Object),
      { currency: "ethereum", chainID: 1 },
      expect.any(Function),
    );
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ id: 4, jsonrpc: "2.0", result: null }),
    );
  });

  it("responds with a UserRejected error when the switch is canceled", async () => {
    dappSwitchEthereumChainLogic.mockRejectedValue(new Error("User canceled"));
    const postMessage = jest.fn();

    await handleWalletSwitchEthereumChain(buildContext(postMessage), switchTo("0x1", 5));

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({
        id: 5,
        jsonrpc: "2.0",
        error: {
          code: 4001,
          message: "error switching chain: User canceled",
          data: { code: 4001, message: "error switching chain: User canceled" },
        },
      }),
    );
  });
});

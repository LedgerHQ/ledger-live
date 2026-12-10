import { onEvmDappMessage } from "../onEvmDappMessage";
import type { DappMessageContext, JsonRpcRequestMessage } from "../../types";

jest.mock("../ethChainId", () => ({ handleEthChainId: jest.fn() }));
jest.mock("../ethAccounts", () => ({ handleEthAccounts: jest.fn() }));
jest.mock("../walletSwitchEthereumChain", () => ({ handleWalletSwitchEthereumChain: jest.fn() }));
jest.mock("../ethSendTransaction", () => ({ handleEthSendTransaction: jest.fn() }));
jest.mock("../personalSign", () => ({ handlePersonalSign: jest.fn() }));
jest.mock("../ethSignTypedData", () => ({ handleEthSignTypedData: jest.fn() }));
jest.mock("../rpcPassthrough", () => ({ handleRpcPassthrough: jest.fn() }));

const { handleEthChainId } = jest.requireMock("../ethChainId");
const { handleEthAccounts } = jest.requireMock("../ethAccounts");
const { handleWalletSwitchEthereumChain } = jest.requireMock("../walletSwitchEthereumChain");
const { handleEthSendTransaction } = jest.requireMock("../ethSendTransaction");
const { handlePersonalSign } = jest.requireMock("../personalSign");
const { handleEthSignTypedData } = jest.requireMock("../ethSignTypedData");
const { handleRpcPassthrough } = jest.requireMock("../rpcPassthrough");

function buildContext(overrides: Partial<DappMessageContext> = {}): DappMessageContext {
  return {
    manifest: { id: "dapp-1", dapp: { provider: "evm", networks: [] } },
    accounts: [],
    currentAccount: { type: "Account", id: "acc-1", freshAddress: "0xACC" },
    signerAccount: { type: "Account", id: "acc-1", freshAddress: "0xACC" },
    currentNetwork: { currency: "ethereum", chainID: 1 },
    postMessage: jest.fn(),
    tracking: {},
    uiHook: {},
    setCurrentAccount: jest.fn(),
    setCurrentAccountHist: jest.fn(),
    wsRef: { current: undefined },
    ...overrides,
  } as unknown as DappMessageContext;
}

function msg(method: string): JsonRpcRequestMessage {
  return { jsonrpc: "2.0", method, id: 1 };
}

describe("onEvmDappMessage — guards", () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => consoleError.mockRestore());

  it("ignores non-jsonrpc-2.0 requests without responding", async () => {
    const context = buildContext();
    await onEvmDappMessage(context, { method: "eth_chainId", id: 1 });

    expect(context.postMessage).not.toHaveBeenCalled();
    expect(handleEthChainId).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
  });

  it("responds with InternalError when no network is selected", async () => {
    const context = buildContext({ currentNetwork: undefined });
    await onEvmDappMessage(context, msg("eth_chainId"));

    expect(context.postMessage).toHaveBeenCalledWith(
      expect.stringContaining("No network selected"),
    );
    expect(handleEthChainId).not.toHaveBeenCalled();
  });
});

describe("onEvmDappMessage — dispatch", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ["eth_chainId", () => handleEthChainId],
    ["eth_requestAccounts", () => handleEthAccounts],
    ["enable", () => handleEthAccounts],
    ["eth_accounts", () => handleEthAccounts],
    ["wallet_switchEthereumChain", () => handleWalletSwitchEthereumChain],
    ["eth_sendTransaction", () => handleEthSendTransaction],
    ["personal_sign", () => handlePersonalSign],
    ["eth_signTypedData", () => handleEthSignTypedData],
    ["eth_signTypedData_v4", () => handleEthSignTypedData],
    ["eth_unknownMethod", () => handleRpcPassthrough],
  ])("routes %s to the right handler", async (method, getHandler) => {
    const context = buildContext();
    await onEvmDappMessage(context, msg(method));
    expect(getHandler()).toHaveBeenCalledTimes(1);
  });
});

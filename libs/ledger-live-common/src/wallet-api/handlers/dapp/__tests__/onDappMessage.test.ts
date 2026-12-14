import { errors } from "../errors";
import { onDappMessage } from "../onDappMessage";
import { dappHandlerRegistry } from "../registry";
import type { DappMessageDeps, JsonRpcRequestMessage } from "../types";

jest.mock("../evm/onEvmDappMessage", () => ({ onEvmDappMessage: jest.fn() }));

const { onEvmDappMessage } = jest.requireMock("../evm/onEvmDappMessage");

const account = { type: "Account", id: "acc-1", freshAddress: "0xACC" };
const parentAccount = { type: "Account", id: "parent-1", freshAddress: "0xPARENT" };

function buildDeps(overrides: Partial<DappMessageDeps> = {}): DappMessageDeps {
  return {
    manifest: { id: "dapp-1", dapp: { provider: "evm", networks: [] } },
    accounts: [account],
    currentAccount: account,
    currentParentAccount: undefined,
    currentNetwork: { currency: "ethereum", chainID: 1 },
    postMessage: jest.fn(),
    tracking: {},
    uiHook: {},
    setCurrentAccount: jest.fn(),
    setCurrentAccountHist: jest.fn(),
    wsRef: { current: undefined },
    ...overrides,
  } as unknown as DappMessageDeps;
}

function msg(method: string): JsonRpcRequestMessage {
  return { jsonrpc: "2.0", method, id: 1 };
}

describe("onDappMessage — guards", () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => consoleError.mockRestore());

  it("responds with UnsupportedMethod when manifest has no dapp provider", async () => {
    const deps = buildDeps({ manifest: { id: "dapp-1" } as never });
    await onDappMessage(deps, msg("eth_chainId"));

    const payload = JSON.parse((deps.postMessage as jest.Mock).mock.calls[0][0]);
    expect(payload).toMatchObject({
      id: 1,
      jsonrpc: "2.0",
      error: {
        code: errors.UnsupportedMethod,
        message: "Unsupported dApp provider: none",
      },
    });
    expect(onEvmDappMessage).not.toHaveBeenCalled();
  });

  it("responds with UnsupportedMethod for an unregistered provider", async () => {
    const deps = buildDeps({
      manifest: { id: "dapp-sol", dapp: { provider: "solana", networks: [] } } as never,
    });
    await onDappMessage(deps, { id: "req-1", method: "connect" });

    const payload = JSON.parse((deps.postMessage as jest.Mock).mock.calls[0][0]);
    expect(payload).toMatchObject({
      id: "req-1",
      jsonrpc: "2.0",
      error: {
        code: errors.UnsupportedMethod,
        message: "Unsupported dApp provider: solana",
      },
    });
    expect(onEvmDappMessage).not.toHaveBeenCalled();
  });

  it("responds with InternalError when no account is selected", async () => {
    const deps = buildDeps({ currentAccount: null });
    await onDappMessage(deps, msg("eth_chainId"));

    expect(deps.postMessage).toHaveBeenCalledWith(expect.stringContaining("No account selected"));
    expect(onEvmDappMessage).not.toHaveBeenCalled();
  });

  it("responds with InternalError when a token account has no parent", async () => {
    const deps = buildDeps({
      currentAccount: { type: "TokenAccount", id: "tok-1" } as never,
      currentParentAccount: undefined,
    });
    await onDappMessage(deps, msg("eth_chainId"));

    expect(deps.postMessage).toHaveBeenCalledWith(
      expect.stringContaining("No parent account found"),
    );
    expect(onEvmDappMessage).not.toHaveBeenCalled();
  });
});

describe("onDappMessage — dispatch", () => {
  beforeEach(() => jest.clearAllMocks());

  it("dispatches evm manifests to the registered EVM handler with shared context", async () => {
    const deps = buildDeps();
    const request = msg("eth_chainId");
    await onDappMessage(deps, request);

    expect(onEvmDappMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        manifest: deps.manifest,
        accounts: [account],
        currentAccount: account,
        signerAccount: account,
        tracking: deps.tracking,
        uiHook: deps.uiHook,
      }),
      request,
    );
  });

  it("passes the parent account as signerAccount for a token account", async () => {
    const tokenAccount = { type: "TokenAccount", id: "tok-1" } as never;
    const deps = buildDeps({
      currentAccount: tokenAccount,
      currentParentAccount: parentAccount as never,
    });
    await onDappMessage(deps, msg("eth_chainId"));

    expect(onEvmDappMessage).toHaveBeenCalledWith(
      expect.objectContaining({ signerAccount: parentAccount, currentAccount: tokenAccount }),
      expect.any(Object),
    );
  });

  it("routes a second registered family without touching EVM code or requiring jsonrpc 2.0", async () => {
    const fakeFamilyHandler = jest.fn();
    const customRegistry = {
      ...dappHandlerRegistry,
      fakeFamily: fakeFamilyHandler,
    };
    const deps = buildDeps({
      manifest: { id: "dapp-fake", dapp: { provider: "fakeFamily", networks: [] } } as never,
      currentNetwork: undefined,
    });
    const customPayload = { id: "abc", action: "signPayload", bytes: "deadbeef" };

    await onDappMessage(deps, customPayload, customRegistry);

    expect(fakeFamilyHandler).toHaveBeenCalledTimes(1);
    expect(fakeFamilyHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        manifest: deps.manifest,
        accounts: [account],
        currentAccount: account,
        signerAccount: account,
        currentNetwork: undefined,
      }),
      customPayload,
    );
    expect(onEvmDappMessage).not.toHaveBeenCalled();
  });
});

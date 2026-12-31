/**
 * @jest-environment jsdom
 */
import React from "react";
import { renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { useDappAccountLogic } from "../useDappAccountLogic";
import { getWalletApiIdFromAccountId } from "../../converters";

jest.mock("../../../account", () => ({
  getParentAccount: jest.fn(),
}));

const { getParentAccount } = jest.requireMock("../../../account");

const ethAccount = {
  type: "Account",
  id: "eth-1",
  freshAddress: "0xETH",
  currency: { id: "ethereum" },
} as never;

const tokenAccount = {
  type: "TokenAccount",
  id: "usdc-1",
  token: { id: "ethereum/erc20/usd__coin", parentCurrencyId: "ethereum" },
} as never;

const polygonAccount = {
  type: "Account",
  id: "matic-1",
  freshAddress: "0xMATIC",
  currency: { id: "polygon" },
} as never;

const solanaAccount = {
  type: "Account",
  id: "sol-1",
  freshAddress: "SoLAddress",
  currency: { id: "solana" },
} as never;

const solanaTokenAccount = {
  type: "TokenAccount",
  id: "usdc-sol-1",
  token: { id: "solana/spl/usdc", parentCurrencyId: "solana" },
} as never;

function buildSolanaManifest(id: string) {
  return {
    id,
    dapp: {
      provider: "solana",
      nanoApp: "Solana",
      networks: [{ currency: "solana", cluster: "mainnet-beta" }],
    },
  } as never;
}

function buildManifest(id: string) {
  return {
    id,
    dapp: { networks: [{ currency: "ethereum", chainID: 1 }] },
  } as never;
}

function createWrapper(store: ReturnType<typeof createStore>) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(Provider, { store }, children);
  };
}

function render(props: Parameters<typeof useDappAccountLogic>[0]) {
  return renderHook(() => useDappAccountLogic(props), {
    wrapper: createWrapper(createStore()),
  });
}

describe("useDappAccountLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getParentAccount.mockReturnValue(undefined);
  });

  it("selects the initial account and writes it to history when initialAccountId is provided", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildManifest("dapp-initial"),
      accounts: [ethAccount, polygonAccount],
      setCurrentAccountHistDb,
      initialAccountId: "eth-1",
    });

    expect(result.current.currentAccount).toBe(ethAccount);
    expect(setCurrentAccountHistDb).toHaveBeenCalledTimes(1);
    // the history updater merges the selected account id under the manifest id
    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "dapp-initial": "eth-1" },
    });
  });

  it("restores a compatible account from history (matched on account currency)", () => {
    const { result } = render({
      manifest: buildManifest("dapp-hist"),
      accounts: [ethAccount],
      currentAccountHistDb: { "dapp-hist": "eth-1" },
    });

    expect(result.current.currentAccountFromHist).toBe(ethAccount);
    expect(result.current.currentAccount).toBe(ethAccount);
  });

  it("restores a compatible token account from history (matched on parent currency)", () => {
    const { result } = render({
      manifest: buildManifest("dapp-hist-token"),
      accounts: [tokenAccount],
      currentAccountHistDb: { "dapp-hist-token": "usdc-1" },
    });

    expect(result.current.currentAccountFromHist).toBe(tokenAccount);
  });

  it("ignores a history account whose currency is not supported by the manifest", () => {
    const { result } = render({
      manifest: buildManifest("dapp-hist-incompatible"),
      accounts: [polygonAccount],
      currentAccountHistDb: { "dapp-hist-incompatible": "matic-1" },
    });

    expect(result.current.currentAccountFromHist).toBeUndefined();
    expect(result.current.currentAccount).toBeNull();
  });

  it("ignores history when the referenced account is not in the accounts list", () => {
    const { result } = render({
      manifest: buildManifest("dapp-hist-missing"),
      accounts: [ethAccount],
      currentAccountHistDb: { "dapp-hist-missing": "unknown-id" },
    });

    expect(result.current.currentAccountFromHist).toBeUndefined();
  });

  it("resolves the parent account of the current account", () => {
    getParentAccount.mockReturnValue(ethAccount);
    const { result } = render({
      manifest: buildManifest("dapp-parent"),
      accounts: [ethAccount, tokenAccount],
      currentAccountHistDb: { "dapp-parent": "usdc-1" },
    });

    expect(result.current.currentParentAccount).toBe(ethAccount);
    expect(getParentAccount).toHaveBeenCalledWith(tokenAccount, [ethAccount, tokenAccount]);
  });

  it("restores a Solana account from history for a Solana manifest", () => {
    const { result } = render({
      manifest: buildSolanaManifest("sol-hist"),
      accounts: [solanaAccount],
      currentAccountHistDb: { "sol-hist": "sol-1" },
    });

    expect(result.current.currentAccountFromHist).toBe(solanaAccount);
    expect(result.current.currentAccount).toBe(solanaAccount);
  });

  it("restores a Solana token account from history through its parent currency", () => {
    const { result } = render({
      manifest: buildSolanaManifest("sol-hist-token"),
      accounts: [solanaTokenAccount],
      currentAccountHistDb: { "sol-hist-token": "usdc-sol-1" },
    });

    expect(result.current.currentAccountFromHist).toBe(solanaTokenAccount);
  });

  it("ignores an EVM history account for a Solana manifest", () => {
    const { result } = render({
      manifest: buildSolanaManifest("sol-hist-evm"),
      accounts: [ethAccount],
      currentAccountHistDb: { "sol-hist-evm": "eth-1" },
    });

    expect(result.current.currentAccountFromHist).toBeUndefined();
    expect(result.current.currentAccount).toBeNull();
  });

  it("ignores history when the manifest has no dapp", () => {
    const { result } = render({
      manifest: { id: "no-dapp" } as never,
      accounts: [ethAccount],
      currentAccountHistDb: { "no-dapp": "eth-1" },
    });

    expect(result.current.currentAccountFromHist).toBeUndefined();
  });

  it("selects the initial account from its Wallet API id", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildManifest("dapp-initial-wallet-api-id"),
      accounts: [polygonAccount, ethAccount],
      setCurrentAccountHistDb,
      initialAccountId: getWalletApiIdFromAccountId("eth-1"),
    });

    expect(result.current.currentAccount).toBe(ethAccount);
    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "dapp-initial-wallet-api-id": "eth-1" },
    });
  });

  it("ignores an initial Wallet API id whose account is not supported by the manifest", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildSolanaManifest("sol-initial-wallet-api-id-incompatible"),
      accounts: [ethAccount],
      setCurrentAccountHistDb,
      initialAccountId: getWalletApiIdFromAccountId("eth-1"),
    });

    expect(result.current.currentAccount).toBeNull();
    expect(setCurrentAccountHistDb).not.toHaveBeenCalled();
  });

  it("selects a compatible initial Solana account for a Solana manifest", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildSolanaManifest("sol-initial"),
      accounts: [ethAccount, solanaAccount],
      setCurrentAccountHistDb,
      initialAccountId: "sol-1",
    });

    expect(result.current.currentAccount).toBe(solanaAccount);
    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "sol-initial": "sol-1" },
    });
  });

  it("ignores an initial account whose currency is not supported by the manifest", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildSolanaManifest("sol-initial-incompatible"),
      accounts: [ethAccount],
      setCurrentAccountHistDb,
      initialAccountId: "eth-1",
    });

    expect(result.current.currentAccount).toBeNull();
    expect(setCurrentAccountHistDb).not.toHaveBeenCalled();
  });

  it("ignores an initial account that is not in the accounts list", () => {
    const setCurrentAccountHistDb = jest.fn();
    const { result } = render({
      manifest: buildManifest("dapp-initial-missing"),
      accounts: [ethAccount],
      setCurrentAccountHistDb,
      initialAccountId: "unknown-id",
    });

    expect(result.current.currentAccount).toBeNull();
    expect(setCurrentAccountHistDb).not.toHaveBeenCalled();
  });

  it("keeps the current account isolated per manifest", () => {
    const store = createStore();
    const wrapper = createWrapper(store);
    const evm = renderHook(
      () =>
        useDappAccountLogic({
          manifest: buildManifest("dapp-a"),
          accounts: [ethAccount],
          currentAccountHistDb: { "dapp-a": "eth-1" },
        }),
      { wrapper },
    );
    const solana = renderHook(
      () =>
        useDappAccountLogic({
          manifest: buildSolanaManifest("dapp-b"),
          accounts: [solanaAccount],
        }),
      { wrapper },
    );

    expect(evm.result.current.currentAccount).toBe(ethAccount);
    expect(solana.result.current.currentAccount).toBeNull();
  });
});

import { act, renderHook } from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useSelectAccount } from "./helpers";

const mockOpenAssetAndAccount = jest.fn();

jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetAndAccount", () => ({
  useOpenAssetAndAccount: () => ({ openAssetAndAccount: mockOpenAssetAndAccount }),
}));

jest.mock("~/renderer/drawers/Provider", () => ({
  setDrawer: jest.fn(),
}));

const baseManifest: LiveAppManifest = {
  id: "base",
  name: "Base",
  private: false,
  url: "https://example.com",
  homepageUrl: "https://example.com",
  icon: "",
  platforms: ["desktop"],
  providerTestBaseUrl: "",
  providerTestId: "",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  categories: [],
  currencies: "*",
  content: { shortDescription: { en: "Test" }, description: { en: "Test" } },
  permissions: [],
  domains: ["https://example.com"],
  visibility: "complete",
};

const solanaManifest: LiveAppManifest = {
  ...baseManifest,
  id: "solana-dapp",
  name: "Solana Dapp",
  dapp: {
    provider: "solana",
    nanoApp: "Solana",
    networks: [{ currency: "solana", cluster: "mainnet-beta" }],
  },
};

const evmManifest: LiveAppManifest = {
  ...baseManifest,
  id: "evm-dapp",
  name: "Evm Dapp",
  dapp: {
    provider: "evm",
    nanoApp: "Ethereum",
    networks: [
      { currency: "ethereum", chainID: 1 },
      { currency: "polygon", chainID: 137 },
    ],
  },
};

describe("useSelectAccount", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens the selection filtered on the Solana currency of a Solana manifest", () => {
    const { result } = renderHook(() =>
      useSelectAccount({ manifest: solanaManifest, setCurrentAccountHistDb: jest.fn() }),
    );

    act(() => {
      result.current.onSelectAccount();
    });

    expect(mockOpenAssetAndAccount).toHaveBeenCalledWith(
      expect.objectContaining({ currencies: ["solana"], areCurrenciesFiltered: true }),
    );
  });

  it("opens the selection filtered on every network currency of an EVM manifest", () => {
    const { result } = renderHook(() =>
      useSelectAccount({ manifest: evmManifest, setCurrentAccountHistDb: jest.fn() }),
    );

    act(() => {
      result.current.onSelectAccount();
    });

    expect(mockOpenAssetAndAccount).toHaveBeenCalledWith(
      expect.objectContaining({ currencies: ["ethereum", "polygon"] }),
    );
  });

  it("stores the selected Solana account as the current account of the manifest", () => {
    const setCurrentAccountHistDb = jest.fn();
    const account = genAccount("solana-selected", {
      currency: getCryptoCurrencyById("solana"),
    });
    const { result } = renderHook(() =>
      useSelectAccount({ manifest: solanaManifest, setCurrentAccountHistDb }),
    );

    act(() => {
      result.current.onSelectAccount();
    });
    act(() => {
      mockOpenAssetAndAccount.mock.calls[0][0].onSuccess(account);
    });

    expect(setDrawer).toHaveBeenCalled();
    expect(result.current.currentAccount).toBe(account);
    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "solana-dapp": account.id },
    });
  });

  it("closes the drawer when the selection is cancelled", () => {
    const { result } = renderHook(() =>
      useSelectAccount({
        manifest: { ...solanaManifest, id: "solana-dapp-cancel" },
        setCurrentAccountHistDb: jest.fn(),
      }),
    );

    act(() => {
      result.current.onSelectAccount();
    });
    act(() => {
      mockOpenAssetAndAccount.mock.calls[0][0].onCancel();
    });

    expect(setDrawer).toHaveBeenCalledTimes(1);
    expect(result.current.currentAccount).toBeNull();
  });
});

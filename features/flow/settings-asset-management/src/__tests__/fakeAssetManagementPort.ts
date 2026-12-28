import { createFakePort } from "@features/flow-settings/testing";
import type { AssetManagementSettingsPort } from "../ports";
import type {
  AssetManagementSettingsValues,
  AssetManagementUpdate,
  CryptoAsset,
  HiddenTokenGroup,
} from "../types";

const DEFAULT_VALUES: AssetManagementSettingsValues = {
  hideEmptyTokenAccounts: false,
  filterTokenOperationsZeroAmount: false,
};

export const BITCOIN: CryptoAsset = {
  id: "bitcoin",
  name: "Bitcoin",
  ticker: "BTC",
  confirmations: { value: 2, min: 1, max: 6 },
  units: [
    { id: "8", code: "BTC" },
    { id: "5", code: "mBTC" },
    { id: "0", code: "sat" },
  ],
  unitId: "8",
};

export const STELLAR: CryptoAsset = {
  id: "stellar",
  name: "Stellar",
  ticker: "XLM",
  units: [{ id: "7", code: "XLM" }],
  unitId: "7",
};

type FakePortOptions = Readonly<{
  withClosedHandler?: boolean;
  withOpenHiddenAssets?: boolean;
  /** The crypto assets the app gives; without it the app gives no crypto assets settings. */
  cryptoAssets?: readonly CryptoAsset[];
}>;

/** A port for tests: values change with each update, and the app-only actions are recorded. */
export function createFakeAssetManagementPort(
  initial?: Partial<AssetManagementSettingsValues>,
  hiddenTokens: readonly HiddenTokenGroup[] = [],
  { withClosedHandler = true, withOpenHiddenAssets = false, cryptoAssets }: FakePortOptions = {},
) {
  const { port, updates } = createFakePort<AssetManagementSettingsValues, AssetManagementUpdate>(
    DEFAULT_VALUES,
    initial,
  );
  const showToken = jest.fn();
  const openHiddenAssets = jest.fn();
  const onHiddenTokensClosed = jest.fn();
  const setConfirmations = jest.fn();
  const setUnit = jest.fn();

  const assetManagementPort: AssetManagementSettingsPort = {
    get values() {
      return port.values;
    },
    setValue: port.setValue,
    hiddenTokens,
    showToken,
    ...(withOpenHiddenAssets ? { openHiddenAssets } : {}),
    ...(withClosedHandler ? { onHiddenTokensClosed } : {}),
    ...(cryptoAssets ? { cryptoAssets: { assets: cryptoAssets, setConfirmations, setUnit } } : {}),
  };

  return {
    port: assetManagementPort,
    updates,
    showToken,
    openHiddenAssets,
    onHiddenTokensClosed,
    setConfirmations,
    setUnit,
  };
}

import type { DeviceApps } from "./types.mts";

export const LEGACY_PACKAGES_DIR = "libs/ledgerjs/packages";

export const LEGACY_APPS_FILE = "apps/web-tools/scripts/apdu-registry/legacyApps.mts";

export const HW_APP_DEVICE_APPS: Readonly<Record<string, DeviceApps>> = {
  "hw-app-algorand": ["Algorand"],
  "hw-app-aptos": ["Aptos"],
  "hw-app-btc": ["Bitcoin"],
  "hw-app-canton": ["Canton"],
  "hw-app-celo": ["Celo"],
  "hw-app-cosmos": ["Cosmos"],
  "hw-app-eth": ["Ethereum"],
  "hw-app-exchange": ["Exchange"],
  "hw-app-hedera": ["Hedera"],
  "hw-app-icon": ["ICON"],
  "hw-app-kaspa": ["Kaspa"],
  "hw-app-multiversx": ["MultiversX"],
  "hw-app-near": ["NEAR"],
  "hw-app-polkadot": ["Polkadot"],
  "hw-app-solana": ["Solana"],
  "hw-app-str": ["Stellar"],
  "hw-app-sui": ["Sui"],
  "hw-app-tezos": ["Tezos Wallet"],
  "hw-app-trx": ["Tron"],
  "hw-app-vet": ["VeChain"],
  "hw-app-xrp": ["XRP"],
  "hw-bolos": "os",
  "hw-ledger-key-ring-protocol": ["Ledger Sync"],
};

export const LEGACY_OS_SOURCES: readonly string[] = [
  "libs/ledger-live-common/src/hw",
  "libs/ledger-live-common/src/deviceSDK/commands",
  "libs/device-core/src",
];

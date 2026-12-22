import { buildStandaloneCryptoAssetsStore } from "@features/platform-currencies/legacy";
import { walletCliConfig } from "./config";
import { walletCliLoaders } from "./coin-module-loaders";
import { registerCoinModules } from "@ledgerhq/live-common/coin-modules/registry";
import { setWalletAPIVersion } from "@ledgerhq/live-common/wallet-api/version";
import { WALLET_API_VERSION } from "@ledgerhq/live-common/wallet-api/constants";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { setEnv } from "@shared/env";
import { bridgeEnvToNetworkState } from "@ledgerhq/live-common/network/setup";
import { registerWalletCliDmkTransport } from "./device/register-dmk-transport";
import {
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
} from "@domain/entity-currency-crypto";
import { setCurrenciesResolver } from "@ledgerhq/ledger-wallet-framework/currencies";
import { setCryptoAssetsStore as setFrameworkCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { calApiConfig, withCalServiceUrlOnFailure } from "./shared/cal-config";
import { ledgerClientVersion } from "./shared/client-version";
// Records the caller's environment before this module changes it.
import "./shared/inherited-env";
import { withDefaultUserAgent } from "./shared/default-user-agent";
import { withRefusedTunnelAsResponse } from "./shared/refused-tunnel";
import { applySwapApiBaseOverride } from "./shared/swap-api-base";

/**
 * Ensure USER_ID is set so DMK firmware distribution salt is stable for this CLI.
 */
if (!process.env.USER_ID) {
  process.env.USER_ID = "wallet-cli";
}

setEnv("LEDGER_CLIENT_VERSION", ledgerClientVersion);
process.env.LEDGER_CLIENT_VERSION = ledgerClientVersion;
applySwapApiBaseOverride(process.env);
globalThis.fetch = withRefusedTunnelAsResponse(
  withDefaultUserAgent(globalThis.fetch, ledgerClientVersion),
);
bridgeEnvToNetworkState();

setCurrenciesResolver({
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
});
setWalletAPIVersion(WALLET_API_VERSION);
registerCoinModules(walletCliLoaders);
LiveConfig.setConfig(walletCliConfig);
setFrameworkCryptoAssetsStore(
  withCalServiceUrlOnFailure(
    buildStandaloneCryptoAssetsStore(calApiConfig),
    calApiConfig.calServiceUrl,
  ),
);
registerWalletCliDmkTransport();

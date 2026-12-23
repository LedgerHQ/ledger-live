import Config from "react-native-config";
import { registerAllCoins } from "@ledgerhq/live-common/coin-modules/load-all-coins";
import { listen } from "@ledgerhq/logs";
import { setEnv } from "@shared/env";
import { bridgeEnvToNetworkState } from "@ledgerhq/live-common/network/setup";
import { setWalletAPIVersion } from "@ledgerhq/live-common/wallet-api/version";
import { WALLET_API_VERSION } from "@ledgerhq/live-common/wallet-api/constants";
import { setDeviceMode } from "@ledgerhq/live-common/hw/actions/app";
import { appVersion } from "LLM/utils/appVersion";
import { Platform } from "react-native";
import { setSecp256k1Instance } from "@ledgerhq/live-common/families/bitcoin/logic";
import { setGlobalOnBridgeError } from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import storage from "LLM/storage";
import { liveBlindSigningReporter } from "@ledgerhq/live-dmk-shared";
import {
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
} from "@domain/entity-currency-crypto";
import { setCurrenciesResolver } from "@ledgerhq/ledger-wallet-framework/currencies";
import "./experimental";
import logger, { ConsoleLogger } from "./logger";
import * as secp256k1 from "./logic/secp256k1";
import BigNumber from "bignumber.js";

// The domain registry is the runtime source of truth for currency data.
setCurrenciesResolver({
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
});

registerAllCoins();

const consoleLogger = ConsoleLogger.getLogger();
listen(log => {
  consoleLogger.log(log);
});

setGlobalOnBridgeError(e => logger.critical(e));
persistRents({
  read: () => storage.get<unknown[]>("sponsoredRents"),
  write: saved => {
    storage.save("sponsoredRents", saved).catch(error => logger.critical(error));
  },
}).catch(error => logger.critical(error));
setDeviceMode("event");
setWalletAPIVersion(WALLET_API_VERSION);
liveBlindSigningReporter.setContext({
  platform: "mobile",
  appVersion: appVersion || undefined,
  platformOS: Platform.OS,
  platformVersion: String(Platform.Version),
});

if (Config.FORCE_PROVIDER && !isNaN(parseInt(Config.FORCE_PROVIDER, 10)))
  setEnv("FORCE_PROVIDER", parseInt(Config.FORCE_PROVIDER, 10));

let ledgerClientVersion =
  Platform.OS === "ios" ? `llm-ios/${appVersion}` : `llm-android/${appVersion}`;

if (process.env.NODE_ENV !== "production") {
  ledgerClientVersion += "-dev";
}

setEnv("LEDGER_CLIENT_VERSION", ledgerClientVersion);
process.env.LEDGER_CLIENT_VERSION = ledgerClientVersion;
bridgeEnvToNetworkState();

setSecp256k1Instance(secp256k1);

const BIG_NUMBER_DECIMAL_PLACES = 40;

BigNumber.set({ DECIMAL_PLACES: BIG_NUMBER_DECIMAL_PLACES });

import { EnvName, setEnv, setEnvUnsafe } from "@shared/env";
import { bridgeEnvToNetworkState } from "@ledgerhq/live-common/network/setup";
import { listen } from "@ledgerhq/logs";
import { registerAllCoins } from "@ledgerhq/live-common/coin-modules/load-all-coins";
import { setWalletAPIVersion } from "@ledgerhq/live-common/wallet-api/version";
import { WALLET_API_VERSION } from "@ledgerhq/live-common/wallet-api/constants";
import BigNumber from "bignumber.js";
import {
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
} from "@domain/entity-currency-crypto";
import { setCurrenciesResolver } from "@ledgerhq/ledger-wallet-framework/currencies";

// The domain registry is the runtime source of truth for currency data.
setCurrenciesResolver({
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
});

setWalletAPIVersion(WALLET_API_VERSION);

registerAllCoins({
  getCardanoKeychainObservableRange: () => {
    const range = Number.parseInt(process.env.KEYCHAIN_OBSERVABLE_RANGE ?? "", 10);
    return Number.isNaN(range) ? undefined : range;
  },
});

for (const k in process.env) setEnvUnsafe(k as EnvName, process.env[k]);

// Plain console logger for VERBOSE runs (e2e/CI). No colorize, no file output.
if (process.env.VERBOSE) {
  listen(log => {
    const { type, message, data } = log;
    let level = "info";

    if (type === "apdu" || type === "hw" || type === "speculos" || type.includes("debug")) {
      level = "debug";
    } else if (type.includes("warn")) {
      level = "warn";
    } else if (type.startsWith("network") || type.startsWith("socket")) {
      level = "http";
    } else if (type.includes("error")) {
      level = "error";
    }

    let dataStr = "";
    if (data !== undefined) {
      try {
        dataStr = ` ${JSON.stringify(data)}`;
      } catch {
        dataStr = ` ${String(data)}`;
      }
    }

    let line = `${level}: ${type}`;
    if (message !== undefined) line += `: ${message}`;
    line += dataStr;
    console.log(line);
  });
}

const value = "cli/0.0.0";
setEnv("LEDGER_CLIENT_VERSION", value);
bridgeEnvToNetworkState();

const BIG_NUMBER_DECIMAL_PLACES = 40;

BigNumber.set({ DECIMAL_PLACES: BIG_NUMBER_DECIMAL_PLACES });

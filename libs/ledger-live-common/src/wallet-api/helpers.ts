import { log } from "@ledgerhq/logs";
import semver from "semver";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { type CryptoCurrency, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Currency } from "@domain/entity-currency";
import { isCryptoCurrency, isTokenCurrency } from "../currencies";
import type { AppResult } from "../hw/actions/app";
import type { Result as ManagerResult } from "../hw/actions/manager";
import type { AppAndVersion } from "../hw/connectApp";
import type {
  WalletAPICurrency,
  WalletAPISupportedCurrency,
  WalletAPIERC20TokenCurrency,
  WalletAPICryptoCurrency,
  AppManifest,
} from "./types";
import { BITCOIN_SIGN_PSBT_ALLOWED_APPS, WALLET_API_FAMILIES } from "./constants";
import { includes } from "../helpers";
import { isSameDomain, isUrlAllowedByManifestDomains } from "./manifestDomainUtils";

export function isWalletAPISupportedCurrency(
  currency: Currency,
): currency is WalletAPISupportedCurrency {
  if (isCryptoCurrency(currency)) {
    return includes(WALLET_API_FAMILIES, currency.family);
  }

  if (isTokenCurrency(currency)) {
    return includes(WALLET_API_FAMILIES, getCryptoCurrencyById(currency.parentCurrencyId).family);
  }
  return false;
}

/**
 * Whether `bitcoin.signPsbt` may sign with the requested options on an account of `currency`.
 * No `hwAppId`, or the currency's own app, keeps the default app. Any other app must be allowed for
 * that currency. Dependencies are not checked: they only get installed, the signing app is still
 * `hwAppId`.
 */
export function isBitcoinSignPsbtOptionsAllowed(
  currency: CryptoCurrency,
  options: { hwAppId?: string; dependencies?: string[] } | undefined,
): boolean {
  const hwAppId = options?.hwAppId;
  if (hwAppId === undefined || hwAppId === currency.managerAppName) return true;
  return isAppAllowedInPlaceOfAccountApp(currency, hwAppId);
}

/**
 * Whether `appName` is allowed to sign for accounts of `currency` in place of the currency's own
 * app (e.g. an app derived from the Bitcoin app). Such an app does not need the account's app on
 * the device.
 */
export function isAppAllowedInPlaceOfAccountApp(
  currency: CryptoCurrency,
  appName: string | undefined,
): boolean {
  return (
    appName !== undefined && (BITCOIN_SIGN_PSBT_ALLOWED_APPS[currency.id]?.has(appName) ?? false)
  );
}

export function isWalletAPICryptoCurrency(
  currency: WalletAPICurrency,
): currency is WalletAPICryptoCurrency {
  return currency.type === "CryptoCurrency";
}

export function isWalletAPITokenCurrency(
  currency: WalletAPICurrency,
): currency is WalletAPIERC20TokenCurrency {
  return currency.type === "TokenCurrency";
}

export function isWalletAPIERC20TokenCurrency(
  currency: WalletAPICurrency,
): currency is WalletAPIERC20TokenCurrency {
  return currency.type === "TokenCurrency" && currency.standard === "ERC20";
}

export function addParamsToURL(
  url: URL,
  inputs?: Record<string, string | boolean | undefined>,
): void {
  if (inputs) {
    const keys = Object.keys(inputs);

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = inputs[key];

      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
}

type getHostHeadersParams = {
  client: string;
  theme: "light" | "dark";
};

export function getClientHeaders(params: getHostHeadersParams): Record<string, string> {
  return {
    "x-ledger-host": params.client,
    "x-ledger-host-theme": params.theme,
  };
}

/**
 * Validates a URL by checking it shares the manifest's registrable domain (eTLD+1)
 * and protocol. Subdomains of the manifest's domain are allowed
 * (e.g. https://cdn.example.com is accepted when the manifest is at
 * https://app.example.com), which is intentional so live apps can navigate
 * across their own subdomains. For hosts without a public suffix (localhost,
 * raw IPs, .local) the check tightens to strict same-origin (host:port + protocol),
 * preventing cross-port pivots like localhost:3000 → localhost:8080.
 *
 * Scheme must match the manifest's scheme and must be http: or https: (never
 * javascript:, data:, file:, ftp:, etc.). In production builds, only https: is
 * accepted; http: is permitted in development so http://localhost manifests
 * can be loaded.
 *
 * When `enforceManifestDomains` is set (the manifest domain check is on), the URL's origin
 * must also be listed in the manifest's `domains`, so a subdomain the manifest does not
 * declare is rejected.
 *
 * @param url - The URL to validate
 * @param manifest - The manifest whose URL and domains the URL is checked against
 * @param enforceManifestDomains - Whether the manifest's `domains` are enforced
 * @returns true if the URL passes the registrable-domain and protocol checks, and the
 * manifest-domains check when enforced
 */
const isWhitelistedDomain = (
  url: string,
  manifest: AppManifest,
  enforceManifestDomains: boolean,
): boolean => {
  const manifestUrl = manifest.url.toString();
  try {
    const parsedUrl = new URL(url);
    const parsedManifestUrl = new URL(manifestUrl);

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      log(
        "wallet-api/helpers",
        `isWhitelistedDomain: invalid URL: scheme '${parsedUrl.protocol}' is not allowed`,
      );
      return false;
    }

    // Production builds only accept https. http is permitted in dev so local
    // manifests (http://localhost) can be loaded; the dead branch is stripped
    // at build time by the bundler's NODE_ENV inlining.
    if (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:") {
      log(
        "wallet-api/helpers",
        "isWhitelistedDomain: invalid URL: only https is allowed in production",
      );
      return false;
    }

    if (parsedUrl.protocol !== parsedManifestUrl.protocol) {
      log(
        "wallet-api/helpers",
        `isWhitelistedDomain: invalid URL: scheme '${parsedUrl.protocol}' does not match manifest scheme '${parsedManifestUrl.protocol}'`,
      );
      return false;
    }

    if (!isSameDomain(url, manifestUrl)) {
      log("wallet-api/helpers", "isWhitelistedDomain: URL not on same domain as manifest");
      return false;
    }

    if (enforceManifestDomains && !isUrlAllowedByManifestDomains(url, manifest.domains ?? [])) {
      log("wallet-api/helpers", "isWhitelistedDomain: URL origin not in manifest domains", {
        origin: parsedUrl.origin,
        manifestId: manifest.id,
      });
      return false;
    }

    return true;
  } catch (error) {
    // Invalid URL format
    log("wallet-api/helpers", "isWhitelistedDomain: invalid URL format", { error: String(error) });
    return false;
  }
};

const buildInitialURL = (
  inputs: Record<string, string | boolean | undefined> | undefined,
  manifest: AppManifest,
  isGoToURLAllowed: boolean,
): string => {
  try {
    if (isGoToURLAllowed && typeof inputs?.goToURL === "string") {
      if (manifest.params) {
        const goToURL = new URL(inputs.goToURL);
        goToURL.searchParams.set("params", JSON.stringify(manifest.params));
        return goToURL.toString();
      }
      return inputs.goToURL;
    }

    const url = new URL(manifest.url.toString());

    // Filter out goToURL from inputs to prevent it from being added as a query parameter
    // when validation fails
    const { goToURL, ...filteredInputs } = inputs || {};

    addParamsToURL(url, filteredInputs);

    if (manifest.params) {
      url.searchParams.set("params", JSON.stringify(manifest.params));
    }

    return url.toString();
  } catch (e) {
    if (e instanceof Error)
      log("wallet-api/helpers", "getInitialURL error", { message: e.message });

    return manifest.url.toString();
  }
};

type InitialURL = {
  url: string;
  /** The `inputs.goToURL` that failed validation, replaced by the manifest URL. */
  rejectedGoToURL?: string;
};

export const resolveInitialURL = (
  inputs: Record<string, string | boolean | undefined> | undefined,
  manifest: AppManifest,
  { enforceManifestDomains = false }: { enforceManifestDomains?: boolean } = {},
): InitialURL => {
  const goToURL = typeof inputs?.goToURL === "string" ? inputs.goToURL : undefined;
  const isGoToURLAllowed =
    goToURL !== undefined && isWhitelistedDomain(goToURL, manifest, enforceManifestDomains);
  return {
    url: buildInitialURL(inputs, manifest, isGoToURLAllowed),
    rejectedGoToURL: goToURL !== undefined && !isGoToURLAllowed ? goToURL : undefined,
  };
};

export const getInitialURL = (
  inputs: Record<string, string | boolean | undefined> | undefined,
  manifest: AppManifest,
  options: { enforceManifestDomains?: boolean } = {},
) => resolveInitialURL(inputs, manifest, options).url;

export const safeUrl = (url: string) => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

// Copied from https://www.npmjs.com/package/ethereumjs-util
export const isHexPrefixed = (str: string): boolean => {
  if (typeof str !== "string") {
    throw new Error(`[isHexPrefixed] input must be type 'string', received type ${typeof str}`);
  }

  return str[0] === "0" && str[1] === "x";
};

// Copied from https://www.npmjs.com/package/ethereumjs-util
export const stripHexPrefix = (str: string): string => {
  if (typeof str !== "string")
    throw new Error(`[stripHexPrefix] input must be type 'string', received ${typeof str}`);

  return isHexPrefixed(str) ? str.slice(2) : str;
};

export function objectToURLSearchParams(obj: Record<string, unknown>): URLSearchParams {
  const searchParams = new URLSearchParams();

  Object.entries(obj).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (typeof value === "object") {
        searchParams.append(key, JSON.stringify(value));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });

  return searchParams;
}

export function isAppVersionInRange(version: string, range: string): boolean {
  const appVersion = semver.coerce(version, { includePrerelease: true });
  return appVersion !== null && semver.satisfies(appVersion, range, { includePrerelease: true });
}

/**
 * The dashboard firmware (BOLOS) responds to GET_APP_AND_VERSION with its
 * own name and the firmware version when no app is open. We synthesize the
 * same shape here so that wallet-api `device.transport` / `device.select`
 * with `allowManager: true` resolve with a consistent `AppResult` payload
 * without needing an extra APDU round-trip.
 */
export const bolosAppAndVersionFromDeviceInfo = (deviceInfo: DeviceInfo): AppAndVersion => ({
  name: "BOLOS",
  version: deviceInfo.version,
  flags: deviceInfo.seFlags,
});

export const managerResultToAppResult = (result: ManagerResult): AppResult => ({
  device: result.device,
  appAndVersion: bolosAppAndVersionFromDeviceInfo(result.deviceInfo),
});

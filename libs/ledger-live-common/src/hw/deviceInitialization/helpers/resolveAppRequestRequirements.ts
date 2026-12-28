import invariant from "invariant";
import {
  getDerivationScheme,
  getDerivationModesForCurrency,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { loadAccountModuleForFamily } from "../../../coin-modules/registry";
import type { ConnectAppRequest, RequiresDerivation } from "../../connectApp";
import type {
  AppRequestInput,
  EnsureAppReadyInput,
} from "../../../device/use-cases/ensureAppReady/types";

export type ResolvedAppRequirements = {
  appName: string;
  dependencies?: string[];
  requireLatestFirmware?: boolean;
  allowPartialDependencies: boolean;
  allowNonOnboardedDevice?: boolean;
  requireSecureConnection?: boolean;
  requiresDerivation?: RequiresDerivation;
};

/**
 * Map between an AppRequest and a ResolvedAppRequirements, allowing us to
 * specify an account or a currency without resolving manually the actual
 * applications we depend on in order to access the flow.
 */
export async function resolveAppRequestRequirements(
  appRequest: AppRequestInput & {
    derivationPath?: string;
    getAddressParams?: RequiresDerivation["getAddressParams"];
  },
): Promise<ResolvedAppRequirements> {
  let derivationPath;

  const {
    account,
    requireLatestFirmware,
    allowPartialDependencies = false,
    allowNonOnboardedDevice,
    requireSecureConnection,
    dependencies: appDependencies,
  } = appRequest;
  let { appName, currency } = appRequest;

  if (!currency && account) {
    currency = account.currency;
  }

  if (!appName && currency) {
    appName = currency.managerAppName;
  }

  invariant(appName, "appName or currency or account is missing");

  let dependencies: string[] | undefined = undefined;
  if (appDependencies) {
    dependencies = (await Promise.all(appDependencies.map(resolveAppRequestRequirements))).map(
      requirements => requirements.appName,
    );
  }

  if (!currency) {
    return {
      appName,
      dependencies,
      requireLatestFirmware,
      allowPartialDependencies,
      allowNonOnboardedDevice,
      requireSecureConnection,
    };
  }

  let getAddressParams;

  if (account) {
    derivationPath = account.freshAddressPath;
    const accountModule = await loadAccountModuleForFamily(account.currency.family);
    getAddressParams = accountModule?.injectGetAddressParams?.(account);
  } else if (appRequest.derivationPath !== undefined) {
    derivationPath = appRequest.derivationPath;
    getAddressParams = appRequest.getAddressParams;
  } else {
    const modes = getDerivationModesForCurrency(currency);
    derivationPath = runDerivationScheme(
      getDerivationScheme({
        currency,
        derivationMode: modes[modes.length - 1],
      }),
      currency,
    );
  }

  return {
    appName,
    dependencies,
    requireLatestFirmware,
    requiresDerivation: {
      path: derivationPath,
      currencyId: currency.id,
      ...(getAddressParams && { getAddressParams }),
    },
    allowPartialDependencies,
    allowNonOnboardedDevice,
    requireSecureConnection,
  };
}

export function toConnectAppRequest(requirements: ResolvedAppRequirements): ConnectAppRequest {
  return {
    appName: requirements.appName,
    dependencies: requirements.dependencies,
    requireLatestFirmware: requirements.requireLatestFirmware,
    allowPartialDependencies: requirements.allowPartialDependencies,
    requiresDerivation: requirements.requiresDerivation,
  };
}

export function toEnsureAppReadyInput(
  requirements: ResolvedAppRequirements,
): Omit<EnsureAppReadyInput, "expectedAccount" | "deprecation"> {
  return {
    appName: requirements.appName,
    dependencies: requirements.dependencies ?? [],
    requireLatestFirmware: requirements.requireLatestFirmware ?? false,
    allowNonOnboardedDevice: requirements.allowNonOnboardedDevice,
    requireSecureConnection: requirements.requireSecureConnection,
    requiresDerivation: requirements.requiresDerivation,
  };
}

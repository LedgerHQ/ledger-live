import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import semver from "semver";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import type { ConnectAppDAInput } from "@ledgerhq/live-dmk-shared";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  buildApplicationDependency,
  type GetMinVersion,
} from "../../../buildApplicationDependency";
import getAddress from "../../../../hw/getAddress";
import type { EnsureAppReadyInput } from "../types";

export type { GetMinVersion };
export type GetDeprecationConfig = (
  appName: string,
  dependencies?: string[],
) => ConnectAppDAInput["deprecationConfig"];

function createRequiredDerivation(params: {
  dmk: DeviceManagementKit;
  sessionId: string;
  ensureAppReadyInput: EnsureAppReadyInput;
}): ConnectAppDAInput["requiredDerivation"] {
  const { dmk, sessionId, ensureAppReadyInput } = params;
  const { requiresDerivation } = ensureAppReadyInput;

  if (!requiresDerivation) {
    return undefined;
  }

  return async () => {
    const transport = new DmkCompatTransport(dmk, sessionId);
    const { currencyId, ...derivationRest } = requiresDerivation;

    dmk._unsafeBypassIntentQueue({ bypass: true, sessionId });

    try {
      const derivation = await getAddress(transport, {
        currency: getCryptoCurrencyById(currencyId),
        ...derivationRest,
      });

      return derivation.address;
    } finally {
      dmk._unsafeBypassIntentQueue({ bypass: false, sessionId });
    }
  };
}

function withRequestFloor(getMinVersion: GetMinVersion, requestFloor?: string): GetMinVersion {
  if (requestFloor === undefined) return getMinVersion;
  if (semver.valid(requestFloor) === null) {
    throw new Error(`The app version floor ${requestFloor} is not a semver version`);
  }
  return (appName, model) => {
    const configured = getMinVersion(appName, model);
    const configuredIsHigher =
      configured !== undefined &&
      semver.valid(configured) !== null &&
      semver.gt(configured, requestFloor);
    return configuredIsHigher ? configured : requestFloor;
  };
}

export function buildConnectAppDeviceActionInput(params: {
  dmk: DeviceManagementKit;
  sessionId: string;
  ensureAppReadyInput: EnsureAppReadyInput;
  getMinVersion: GetMinVersion;
  getDeprecationConfig: GetDeprecationConfig;
  unlockTimeout: number;
}): ConnectAppDAInput {
  const {
    dmk,
    sessionId,
    ensureAppReadyInput,
    getMinVersion,
    getDeprecationConfig,
    unlockTimeout,
  } = params;

  return {
    application: buildApplicationDependency(
      ensureAppReadyInput.appName,
      withRequestFloor(getMinVersion, ensureAppReadyInput.minVersion),
    ),
    dependencies: ensureAppReadyInput.dependencies.map(appName =>
      buildApplicationDependency(appName, getMinVersion),
    ),
    requireLatestFirmware: ensureAppReadyInput.requireLatestFirmware,
    allowMissingApplication: false,
    allowNonOnboardedDevice: ensureAppReadyInput.allowNonOnboardedDevice ?? false,
    requireSecureConnection: ensureAppReadyInput.requireSecureConnection ?? false,
    unlockTimeout,
    requiredDerivation: createRequiredDerivation({
      dmk,
      sessionId,
      ensureAppReadyInput,
    }),
    deprecationConfig: getDeprecationConfig(
      ensureAppReadyInput.appName,
      ensureAppReadyInput.dependencies,
    ),
  };
}

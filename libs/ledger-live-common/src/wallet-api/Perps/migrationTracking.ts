import { HYPERCORE_CURRENCY_ID } from "./constants";

export type MigrationErrorCategory = "device" | "validation" | "unknown";

export const MIGRATION_TRACKING_PROPERTIES = {
  flow: "perps",
  flowInitiatedFrom: "Perps",
  currency: HYPERCORE_CURRENCY_ID,
} as const;

export const NO_ACCOUNT_AT_LEGACY_ADDRESS = "NoAccountAtLegacyAddress";

export type MigrationValidationErrorCode =
  | "MissingParams"
  | "MigrationNotSupported"
  | "LegacyAccountNotFound"
  | "InvalidLegacyAccount";

/** Letters and underscores only: an error name can carry free text, which is never tracked. */
const TRACKABLE_ERROR_NAME = /^[A-Za-z][A-Za-z_]{0,63}$/;
const DEVICE_ERROR_NAME = /Transport|Device|Locked|Disconnected/;

export function getMigrationErrorProperties(error: unknown): {
  errorCode: string;
  errorCategory: MigrationErrorCategory;
} {
  const name = error instanceof Error ? error.name : "";
  if (!TRACKABLE_ERROR_NAME.test(name)) return { errorCode: "unknown", errorCategory: "unknown" };
  return { errorCode: name, errorCategory: DEVICE_ERROR_NAME.test(name) ? "device" : "unknown" };
}

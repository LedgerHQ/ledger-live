import type { TFunction } from "i18next";
import type { AppDispatch } from "~/state-manager/configureStore";
import { initAccounts } from "~/renderer/actions/accounts";
import { fetchSettings } from "~/renderer/actions/settings";
import { decodeAccountRawEntries } from "./decodeAccountEntries";
import type { AppJson, FailedAccountEntry } from "./types";

export type AppJsonImportResult = {
  importedCount: number;
  failedCount: number;
  failedEntries: FailedAccountEntry[];
};

export class InvalidAppJsonError extends Error {}

export async function importAppJsonFile(
  content: string,
  dispatch: AppDispatch,
  t: TFunction,
): Promise<AppJsonImportResult> {
  const parsed: AppJson = JSON.parse(content);
  if (!parsed.data)
    throw new InvalidAppJsonError(t("settings.developer.appJsonImporter.missingDataField"));

  const { accounts: rawAccounts, settings } = parsed.data;
  if (typeof rawAccounts === "string") {
    throw new InvalidAppJsonError(t("settings.developer.appJsonImporter.encryptedAccounts"));
  }

  let importedCount = 0;
  let failedEntries: FailedAccountEntry[] = [];
  if (Array.isArray(rawAccounts) && rawAccounts.length > 0) {
    const { decoded, failed } = await decodeAccountRawEntries(rawAccounts);
    dispatch(initAccounts(decoded));
    importedCount = decoded.length;
    failedEntries = failed;
  }
  if (settings) dispatch(fetchSettings(settings));

  return { importedCount, failedCount: failedEntries.length, failedEntries };
}

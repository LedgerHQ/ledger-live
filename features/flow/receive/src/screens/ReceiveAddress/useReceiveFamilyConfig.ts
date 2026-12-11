import { useMemo } from "react";
import type { AccountReceive } from "@domain/entity-account-receive";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { DEFAULT_RECEIVE_FAMILY_CONFIG } from "../../logic/resolveReceiveFamilyConfig";
import type { ReceiveFamilyConfig, ReceiveFamilyConfigPort } from "../../types";

type Params = Readonly<{
  getFamilyConfig: ReceiveFamilyConfigPort | undefined;
  asset: Pick<CryptoOrTokenCurrency, "id" | "type"> | undefined;
  receive: AccountReceive | undefined;
  accountExistence: AccountExistence | undefined;
}>;

/**
 * The family's config over the defaults, read again as the account data arrives; `undefined`
 * until the family can be asked, so Verify does not start without its device exclusions.
 */
export function useReceiveFamilyConfig({
  getFamilyConfig,
  asset,
  receive,
  accountExistence,
}: Params): ReceiveFamilyConfig | undefined {
  return useMemo(() => {
    if (!getFamilyConfig) return DEFAULT_RECEIVE_FAMILY_CONFIG;
    if (!asset) return undefined;
    return {
      ...DEFAULT_RECEIVE_FAMILY_CONFIG,
      ...getFamilyConfig({ asset, receive, accountExistence }),
    };
  }, [getFamilyConfig, asset, receive, accountExistence]);
}

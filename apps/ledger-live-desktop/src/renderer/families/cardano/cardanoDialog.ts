import type { AccountId } from "@domain/entity-account";
import { openFamilyDialog } from "LLD/features/FamilyDialogs/familyDialogs";

type CardanoDialogParams = Readonly<{ screen: "voteDelegation" }>;

export const openCardanoDialog = (accountId: AccountId, params: CardanoDialogParams) =>
  openFamilyDialog(accountId, params);

export function isCardanoDialogParams(params: unknown): params is CardanoDialogParams {
  return (
    typeof params === "object" &&
    params !== null &&
    "screen" in params &&
    params.screen === "voteDelegation"
  );
}

import type { AccountTrackingFacts } from "@features/flow-account-detail";
import type { AccountDetailTarget } from "../types";

export const getAccountTrackingFacts = ({
  currency,
}: Pick<AccountDetailTarget, "currency">): AccountTrackingFacts => ({
  networkId: currency.id,
});

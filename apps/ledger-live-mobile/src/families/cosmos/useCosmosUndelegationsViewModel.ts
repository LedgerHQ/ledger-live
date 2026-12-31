import { mapUnbondings } from "@ledgerhq/live-common/families/cosmos/logic";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import type { StakingAccount } from "@ledgerhq/types-live";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { formatDateFromNow } from "LLM/features/AccountDetail/utils/formatDateFromNow";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { discreetModeSelector } from "~/reducers/settings";
import { useAccountName } from "~/reducers/wallet";
import { useCosmosValidatorLink } from "./useCosmosValidatorLink";

const noop = () => undefined;

export const useCosmosUndelegationsViewModel = (
  account: CosmosAccount & StakingAccount,
): AccountDelegationsProps | undefined => {
  const { t } = useTranslation();
  const discreet = useSelector(discreetModeSelector);
  const unit = useAccountUnit(account);
  const accountName = useAccountName(account);
  const openValidator = useCosmosValidatorLink(account);
  const { unbondings, validators = [] } = account.stakingResources;

  if (unbondings.length === 0) return undefined;

  const undelegations = mapUnbondings(unbondings, validators, unit).map((unbonding, index) => ({
    ...unbonding,
    rowId: `unbonding-${index}-${unbonding.validatorAddress}`,
  }));

  return {
    title: t("account.undelegation.sectionLabel"),
    columns: [
      { id: "delegated", label: t("cosmos.delegation.Amount") },
      { id: "completionDate", label: t("cosmos.delegation.drawer.completionDate") },
      { id: "account", label: t("delegation.delegatedAccount") },
    ],
    rows: undelegations.map(
      ({ rowId, validator, validatorAddress, formattedAmount, completionDate }) => ({
        id: rowId,
        validator: { name: validator?.name ?? validatorAddress },
        status: { label: t("cosmos.delegation.drawer.inactive"), appearance: "error" },
        details: validatorAddress,
        cells: {
          delegated: { value: formattedAmount, sensitive: true },
          completionDate: { value: formatDateFromNow(t, completionDate.valueOf()) },
          account: { value: accountName },
        },
        actions: [],
      }),
    ),
    discreet,
    openValidatorLabel: t("delegation.validator"),
    onOpenValidator: rowId => {
      const undelegation = undelegations.find(item => item.rowId === rowId);
      if (undelegation) openValidator(undelegation.validatorAddress);
    },
    onSelectRowAction: noop,
    onSelectHeaderAction: noop,
    onStartDelegating: noop,
    testID: "account-detail-cosmos-undelegations",
  };
};

import { useTranslation } from "react-i18next";
import cryptoFactory from "@ledgerhq/live-common/families/cosmos/chain";
import { mapUnbondings } from "@ledgerhq/live-common/families/cosmos/logic";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import type { StakingAccount } from "@ledgerhq/types-live";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { delegationAmountCell } from "LLD/features/AccountDetail/utils/delegationAmountCell";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { fromNow } from "~/renderer/hooks/useDateFormatter";
import { useCosmosValidatorLink } from "./useCosmosValidatorLink";

const noop = () => undefined;

export const useCosmosUndelegationsViewModel = (
  account: CosmosAccount & StakingAccount,
): AccountDelegationsProps | undefined => {
  const { t } = useTranslation();
  const discreet = useDiscreetMode();
  const unit = useAccountUnit(account);
  const openValidator = useCosmosValidatorLink(account);
  const { unbondings, validators = [] } = account.stakingResources;

  if (unbondings.length === 0) return undefined;

  const undelegations = mapUnbondings(unbondings, validators, unit).map((unbonding, index) => ({
    ...unbonding,
    rowId: `unbonding-${index}-${unbonding.validatorAddress}`,
  }));
  const { unbondingPeriod } = cryptoFactory(account.currency.id);

  return {
    title: t("cosmos.undelegation.header"),
    validatorColumnLabel: t("delegation.validator"),
    statusColumnLabel: t("delegation.status"),
    columns: [
      { id: "delegated", label: t("delegation.delegated") },
      { id: "completionDate", label: t("delegation.completionDate") },
    ],
    rows: undelegations.map(({ rowId, validator, validatorAddress, amount, completionDate }) => ({
      id: rowId,
      validator: { name: validator?.name ?? validatorAddress },
      status: {
        label: t("cosmos.delegation.inactive"),
        appearance: "error",
        tooltip: t("cosmos.undelegation.inactiveTooltip"),
      },
      cells: {
        delegated: delegationAmountCell(unit, amount),
        completionDate: { value: fromNow(completionDate) },
      },
      actions: [],
    })),
    footer: {
      title: t("cosmos.undelegation.headerTooltip", { numberOfDays: unbondingPeriod }),
      description: t("cosmos.undelegation.inactiveTooltip"),
    },
    discreet,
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

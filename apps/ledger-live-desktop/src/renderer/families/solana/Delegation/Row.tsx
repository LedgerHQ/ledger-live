import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import {
  solanaActivationState,
  stakeActions as solanaStakeActions,
  stakeActivePercent,
} from "@ledgerhq/live-common/families/solana/logic";
import { SolanaStakeWithMeta } from "@ledgerhq/live-common/families/solana/types";
import { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import React, { useCallback } from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import Box from "~/renderer/components/Box/Box";
import { focusedShadowStyle } from "~/renderer/components/Box/Tabbable";
import DropDown, { DropDownItem } from "~/renderer/components/DropDownSelector";
import FirstLetterIcon from "~/renderer/components/FirstLetterIcon";
import Image from "~/renderer/components/Image";
import Text from "~/renderer/components/Text";
import ToolTip from "~/renderer/components/Tooltip";
import CheckCircle from "~/renderer/icons/CheckCircle";
import ChevronRight from "~/renderer/icons/ChevronRight";
import ExclamationCircleThin from "~/renderer/icons/ExclamationCircleThin";
import Loader from "~/renderer/icons/Loader";
import { TableLine } from "./Header";
import Discreet from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { VIEW_STAKE_POSITION_DETAILS } from "../useViewStakePositionDetails";
type DelegateModalName =
  | "MODAL_SOLANA_DELEGATION_ACTIVATE"
  | "MODAL_SOLANA_DELEGATION_DEACTIVATE"
  | "MODAL_SOLANA_DELEGATION_REACTIVATE"
  | "MODAL_SOLANA_DELEGATION_WITHDRAW";
type ManageItem = {
  key: DelegateModalName | typeof VIEW_STAKE_POSITION_DETAILS;
  label: React.ReactNode;
};
const VIEW_DETAILS_ITEM: ManageItem = {
  key: VIEW_STAKE_POSITION_DETAILS,
  label: <Trans i18nKey="stakePosition.entry.viewDetails" />,
};
const Wrapper = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  padding: 16px 20px;
`;
const Column = styled(TableLine).attrs<{
  clickable?: boolean;
  strong?: boolean;
}>(p => ({
  ff: "Inter|SemiBold",
  color: p.strong ? "neutral.c100" : "neutral.c80",
  fontSize: 3,
}))<{
  clickable?: boolean;
  strong?: boolean;
}>`
  cursor: ${p => (p.clickable ? "pointer" : "cursor")};
  ${p =>
    p.clickable
      ? `
    &:hover {
      color: ${p.theme.colors.primary.c80};
    }
    `
      : ``}
`;
const Ellipsis = styled.div`
  flex: 1;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
// The selector draws its trigger and its options as clickable divs. A button in each one is
// focusable and its Enter or Space click reaches the handler of the div around it.
const UnstyledButton = styled.button`
  display: flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  &:focus-visible {
    outline: none;
    box-shadow: ${focusedShadowStyle};
  }
`;
const ManageButton = styled(UnstyledButton)`
  flex: 1;
`;
const ActionButton = styled(UnstyledButton)`
  width: 100%;
  height: 100%;
  justify-content: center;
`;
const ManageDropDownItem = ({
  item,
  isActive,
}: {
  item: {
    key: string;
    label: React.ReactNode;
    disabled?: boolean;
    tooltip?: React.ReactNode;
  };
  isActive: boolean;
}) => {
  return (
    <>
      <ToolTip
        content={item.tooltip}
        containerStyle={{
          width: "100%",
        }}
      >
        <DropDownItem disabled={item.disabled} isActive={isActive}>
          <ActionButton type="button" disabled={item.disabled}>
            <Text ff="Inter|SemiBold">{item.label}</Text>
          </ActionButton>
        </DropDownItem>
      </ToolTip>
    </>
  );
};
type Props = {
  account: Account;
  stakeWithMeta: SolanaStakeWithMeta;
  onManageAction: (stakeWithMeta: SolanaStakeWithMeta, action: DelegateModalName) => void;
  onExternalLink: (stakeWithMeta: SolanaStakeWithMeta) => void;
  /** Opens the position in the stake position dialog, listed first when it is set. */
  onViewDetails?: (stakeWithMeta: SolanaStakeWithMeta) => void;
};
export function Row({
  account,
  stakeWithMeta,
  onManageAction,
  onExternalLink,
  onViewDetails,
}: Props) {
  const { stake, meta } = stakeWithMeta;
  const activationState = solanaActivationState(stake);
  const stakeActions: ManageItem[] = [
    ...(onViewDetails ? [VIEW_DETAILS_ITEM] : []),
    ...solanaStakeActions(stake).map(toStakeDropDownItem),
  ];
  const unit = useAccountUnit(account);
  const onSelect = useCallback(
    (action: ManageItem) => {
      if (action.key === VIEW_STAKE_POSITION_DETAILS) onViewDetails?.(stakeWithMeta);
      else onManageAction(stakeWithMeta, action.key);
    },
    [onManageAction, onViewDetails, stakeWithMeta],
  );

  const validatorName = meta.validator?.name || stake.validatorAddress || "-";
  const onExternalLinkClick = () => onExternalLink(stakeWithMeta);
  const formatAmount = (amount: BigNumber | number) => {
    return formatCurrencyUnit(
      unit,
      BigNumber.isBigNumber(amount) ? amount : new BigNumber(amount),
      {
        disableRounding: true,
        alwaysShowSign: false,
        showCode: true,
      },
    );
  };
  return (
    <Wrapper>
      <Column strong clickable onClick={onExternalLinkClick}>
        <Box mr={1}>
          {meta.validator?.img !== undefined && (
            <Image resource={meta.validator.img} height={32} width={32} alt="" />
          )}
          {meta.validator?.img === undefined && <FirstLetterIcon label={validatorName} />}
        </Box>
        <Ellipsis>{validatorName}</Ellipsis>
      </Column>
      <Column>
        {activationState === "active" && (
          <Box color="positiveGreen">
            <ToolTip content={<Trans i18nKey="solana.delegation.activeTooltip" />}>
              <CheckCircle size={14} />
            </ToolTip>
          </Box>
        )}
        {activationState === "inactive" && (
          <Box color="alertRed">
            <ToolTip content={<Trans i18nKey="solana.delegation.inactiveTooltip" />}>
              <ExclamationCircleThin size={14} />
            </ToolTip>
          </Box>
        )}
        {(activationState === "activating" || activationState === "deactivating") && (
          <Box color="orange">
            <ToolTip content={<Trans i18nKey="solana.delegation.inactiveTooltip" />}>
              <Loader size={14} />
            </ToolTip>
          </Box>
        )}
        <Box ml={1}>
          <Trans i18nKey={`solana.delegation.states.${activationState}`} />
        </Box>
      </Column>
      <Column>
        <Discreet>{formatAmount(stake.amount)}</Discreet>
      </Column>
      <Column>{stake.validatorAddress ? stakeActivePercent(stake).toFixed(2) : "0"} %</Column>
      <Column>
        <Discreet>{formatAmount(stake.withdrawableAmount ?? new BigNumber(0))}</Discreet>
      </Column>
      <Column>
        <DropDown items={stakeActions} renderItem={ManageDropDownItem} onChange={onSelect}>
          {({ isOpen }) => {
            return (
              <ManageButton
                type="button"
                aria-expanded={Boolean(isOpen)}
                data-testid={`solana-delegation-row-${stake.positionId}-manage`}
              >
                <Trans i18nKey="common.manage" />
                <span
                  style={{
                    transform: "rotate(90deg)",
                  }}
                >
                  <ChevronRight size={16} />
                </span>
              </ManageButton>
            );
          }}
        </DropDown>
      </Column>
    </Wrapper>
  );
}

function toStakeDropDownItem(stakeAction: string): ManageItem {
  switch (stakeAction) {
    case "activate":
      return {
        key: "MODAL_SOLANA_DELEGATION_ACTIVATE",
        label: <Trans i18nKey="solana.delegation.activate.flow.title" />,
      };
    case "reactivate":
      return {
        key: "MODAL_SOLANA_DELEGATION_REACTIVATE",
        label: <Trans i18nKey="solana.delegation.reactivate.flow.title" />,
      };
    case "deactivate":
      return {
        key: "MODAL_SOLANA_DELEGATION_DEACTIVATE",
        label: <Trans i18nKey="solana.delegation.deactivate.flow.title" />,
      };
    case "withdraw":
      return {
        key: "MODAL_SOLANA_DELEGATION_WITHDRAW",
        label: <Trans i18nKey="solana.delegation.withdraw.flow.title" />,
      };
    default:
      throw new Error(`unsupported stake action: ${stakeAction}`);
  }
}

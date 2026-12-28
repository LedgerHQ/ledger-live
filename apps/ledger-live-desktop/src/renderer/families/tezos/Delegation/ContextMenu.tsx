import React from "react";
import styled, { useTheme } from "styled-components";
import { Trans } from "react-i18next";
import { useDispatch } from "LLD/hooks/redux";
import { useDelegation, useTezosStakingInfo } from "@ledgerhq/live-common/families/tezos/react";
import { openModal } from "~/renderer/actions/modals";
import { RECEIVE_SOURCE_PAGE } from "LLD/features/Receive/types";
import Box from "~/renderer/components/Box";
import Text from "~/renderer/components/Text";
import DropDownSelector, { DropDownItem } from "~/renderer/components/DropDownSelector";
import UserEdit from "~/renderer/icons/UserEdit";
import ArrowDown from "~/renderer/icons/ArrowDown";
import Plus from "~/renderer/icons/Plus";
import StopCircle from "~/renderer/icons/StopCircle";
import { TezosAccount } from "@ledgerhq/live-common/families/tezos/types";
import { IconsLegacy } from "@ledgerhq/react-ui";
import { openReceiveFromLegacyModal } from "~/renderer/modals/Receive/openReceiveFromLegacyModal";

const Container = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
`;
const Item = styled(DropDownItem)`
  width: 160px;
  cursor: pointer;
  white-space: pre-wrap;
  justify-content: flex-start;
  align-items: center;
`;
type Props = {
  account: TezosAccount;
  stakingEnabled: boolean;
};
const ContextMenu = ({ account, stakingEnabled }: Props) => {
  const dispatch = useDispatch();
  const delegation = useDelegation(account);
  const { isDelegated, isStaked } = useTezosStakingInfo(account);
  const theme = useTheme();
  const receiveShouldWarnDelegation = delegation
    ? delegation.receiveShouldWarnDelegation
    : undefined;
  const items = [
    {
      key: "topUp",
      label: <Trans i18nKey="delegation.contextMenu.topUp" />,
      icon: <ArrowDown size={16} />,
      onClick: () =>
        dispatch(
          openReceiveFromLegacyModal({
            account,
            eventType: "tezos",
            startWithWarning: receiveShouldWarnDelegation,
            sourcePage: RECEIVE_SOURCE_PAGE.ACCOUNT_PAGE,
          }),
        ),
    },
    ...(stakingEnabled && isDelegated && !isStaked
      ? [
          {
            key: "stake",
            label: <Trans i18nKey="tezos.delegation.contextMenu.stake" />,
            icon: <Plus size={16} />,
            onClick: () =>
              dispatch(openModal("MODAL_TEZOS_STAKE", { account, skipDelegation: true })),
          },
        ]
      : []),
    {
      key: "redelegate",
      label: <Trans i18nKey="delegation.contextMenu.redelegate" />,
      icon: <UserEdit size={16} />,
      onClick: () =>
        dispatch(
          isStaked
            ? openModal("MODAL_TEZOS_UNSTAKE_REQUIRED", { reason: "changeBaker" })
            : openModal("MODAL_DELEGATE", {
                account,
                eventType: "redelegate",
                stepId: "summary",
              }),
        ),
    },
    {
      key: "stopDelegation",
      label: <Trans i18nKey="delegation.contextMenu.stopDelegation" />,
      icon: <StopCircle size={16} />,
      onClick: () =>
        dispatch(
          isStaked
            ? openModal("MODAL_TEZOS_UNSTAKE_REQUIRED", { reason: "endDelegation" })
            : openModal("MODAL_DELEGATE", {
                account,
                eventType: "undelegate",
                mode: "undelegate",
                stepId: "summary",
              }),
        ),
    },
  ];
  const renderItem = ({
    item,
  }: {
    item: {
      key: string;
      label: React.ReactNode;
      icon: React.ReactNode;
      onClick: () => void;
    };
  }) => {
    const color = item.key === "stopDelegation" ? "alertRed" : "neutral.c100";
    return (
      <Item horizontal flow={2} onClick={item.onClick}>
        {item.icon ? (
          <Box mr={12} color={color}>
            {item.icon}
          </Box>
        ) : null}
        <Text ff="Inter|SemiBold" fontSize={3} color={color}>
          {item.label}
        </Text>
      </Item>
    );
  };
  return (
    <DropDownSelector items={items} renderItem={renderItem} buttonId="tezos-delegation-menu">
      {() => (
        <Container
          style={{
            width: 34,
            padding: 0,
          }}
        >
          <Box horizontal flow={1} alignItems="center" justifyContent="center">
            <IconsLegacy.OthersMedium size={14} color={theme.colors.neutral.c70} />
          </Box>
        </Container>
      )}
    </DropDownSelector>
  );
};
export default ContextMenu;

import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";
import { useSolanaStakesWithMeta } from "@ledgerhq/live-common/families/solana/react";
import { SolanaAccount, SolanaStakeWithMeta } from "@ledgerhq/live-common/families/solana/types";
import { Account, TokenAccount } from "@ledgerhq/types-live";
import React, { useCallback } from "react";
import { Trans } from "react-i18next";
import { useDispatch } from "LLD/hooks/redux";
import styled from "styled-components";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import Box from "~/renderer/components/Box";
import Button from "~/renderer/components/Button";
import LinkWithExternalIcon from "~/renderer/components/LinkWithExternalIcon";
import TableContainer, { TableHeader } from "~/renderer/components/TableContainer";
import Text from "~/renderer/components/Text";
import IconChartLine from "~/renderer/icons/ChartLine";
import DelegateIcon from "~/renderer/icons/Delegate";
import { openURL } from "~/renderer/linking";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { EXIT_INTENT_BY_MODAL, useViewStakePositionDetails } from "../useViewStakePositionDetails";
import { useSolanaEarnEntry } from "../useSolanaEarnEntry";
import { Header } from "./Header";
import { Row } from "./Row";
type DelegateModalName =
  | "MODAL_SOLANA_DELEGATION_ACTIVATE"
  | "MODAL_SOLANA_DELEGATION_DEACTIVATE"
  | "MODAL_SOLANA_DELEGATION_REACTIVATE"
  | "MODAL_SOLANA_DELEGATION_WITHDRAW";

const Wrapper = styled(Box).attrs(() => ({
  p: 3,
}))`
  border-radius: 4px;
  justify-content: space-between;
  align-items: center;
`;
const Delegation = ({ account }: { account: SolanaAccount }) => {
  const dispatch = useDispatch();
  const stakesWithMeta = useSolanaStakesWithMeta(account.currency, account.stakingResources);
  const startEarning = useSolanaEarnEntry(account);
  const onEarnRewards = useCallback(() => {
    if (startEarning) return startEarning();
    dispatch(
      openModal("MODAL_SOLANA_REWARDS_INFO", {
        account,
      }),
    );
  }, [account, dispatch, startEarning]);
  const onDelegate = useCallback(() => {
    if (startEarning) return startEarning();
    dispatch(
      openModal("MODAL_SOLANA_DELEGATE", {
        account,
      }),
    );
  }, [account, dispatch, startEarning]);
  const viewDetails = useViewStakePositionDetails(account);
  const onRedirect = useCallback(
    (stakeWithMeta: SolanaStakeWithMeta, modalName: DelegateModalName) => {
      const exitIntent = EXIT_INTENT_BY_MODAL[modalName];
      const { positionId } = stakeWithMeta.stake;
      if (exitIntent && positionId && viewDetails) {
        viewDetails(positionId, exitIntent);
        return;
      }
      dispatch(
        openModal(modalName, {
          account,
          stakeWithMeta,
        }),
      );
    },
    [account, dispatch, viewDetails],
  );
  const onViewDetails = useCallback(
    ({ stake }: SolanaStakeWithMeta) => {
      if (stake.positionId) viewDetails?.(stake.positionId);
    },
    [viewDetails],
  );
  const explorerView = getDefaultExplorerView(account.currency);
  const ledgerValidatorUrl = useLocalizedUrl(urls.ledgerValidator);
  const onExternalLink = useCallback(
    ({ meta, stake }: SolanaStakeWithMeta) => {
      const url =
        meta.validator?.url ??
        (stake.validatorAddress &&
          explorerView &&
          getAddressExplorer(explorerView, stake.validatorAddress));
      if (url) {
        openURL(url === urls.ledgerValidator ? ledgerValidatorUrl : url);
      }
    },
    [explorerView, ledgerValidatorUrl],
  );
  const hasStakes = stakesWithMeta.length > 0;
  return (
    <>
      {hasStakes ? (
        <TableContainer mb={6}>
          <TableHeader title={<Trans i18nKey="solana.delegation.listHeader" />}>
            <Button
              id={"account-delegate-button"}
              mr={2}
              color="primary.c80"
              small
              onClick={onDelegate}
            >
              <Box horizontal flow={1} alignItems="center">
                <DelegateIcon size={12} />
                <Box>
                  <Trans i18nKey="solana.delegation.delegate" />
                </Box>
              </Box>
            </Button>
          </TableHeader>

          <Header />
          {stakesWithMeta.map((stakeWithMeta, i) => (
            <Row
              stakeWithMeta={stakeWithMeta}
              key={stakeWithMeta.stake.positionId || i}
              account={account}
              onManageAction={onRedirect}
              onExternalLink={onExternalLink}
              onViewDetails={
                viewDetails && stakeWithMeta.stake.positionId ? onViewDetails : undefined
              }
            />
          ))}
        </TableContainer>
      ) : null}

      {!hasStakes && account.spendableBalance.gt(0) ? (
        <TableContainer mb={6}>
          <EarnRewardsCTA account={account} onEarnRewards={onEarnRewards} />
        </TableContainer>
      ) : null}
    </>
  );
};
type EarnRewardsCTAProps = {
  account: Account;
  onEarnRewards: () => void;
};
function EarnRewardsCTA({ account, onEarnRewards }: EarnRewardsCTAProps) {
  return (
    <Wrapper horizontal>
      <Box
        style={{
          maxWidth: "65%",
        }}
      >
        <Text ff="Inter|Medium|SemiBold" color="neutral.c70" fontSize={4}>
          <Trans
            i18nKey="solana.delegation.emptyState.description"
            values={{
              name: account.currency.name,
            }}
          />
        </Text>
        <Box mt={2}>
          <LinkWithExternalIcon
            label={<Trans i18nKey="solana.delegation.emptyState.info" />}
            onClick={() => openURL(urls.solana.staking)}
          />
        </Box>
      </Box>
      <Box>
        <Button primary small onClick={onEarnRewards}>
          <Box horizontal flow={1} alignItems="center">
            <IconChartLine size={12} />
            <Box>
              <Trans i18nKey="solana.delegation.emptyState.delegation" />
            </Box>
          </Box>
        </Button>
      </Box>
    </Wrapper>
  );
}
const Delegations = ({ account }: { account: SolanaAccount | TokenAccount }) => {
  if (account.type !== "Account") return null;
  return <Delegation account={account} />;
};
export default Delegations;

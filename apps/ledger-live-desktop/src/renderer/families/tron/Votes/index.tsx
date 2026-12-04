import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TronVotes } from "@features/flow-coin-ui-tron";
import { useCoinUIHost, type CoinUIAccountProps } from "@features/platform-coin-ui";
import { openURL } from "~/renderer/linking";
import Text from "~/renderer/components/Text";
import Button from "~/renderer/components/Button";
import Box from "~/renderer/components/Box";
import LinkWithExternalIcon from "~/renderer/components/LinkWithExternalIcon";
import IconChartLine from "~/renderer/icons/ChartLine";
import Vote from "~/renderer/icons/Vote";
import Header from "./Header";
import Row from "./Row";
import Footer from "./Footer";
import ToolTip from "~/renderer/components/Tooltip";
import ClaimRewards from "~/renderer/icons/ClaimReward";
import TableContainer, { TableHeader } from "~/renderer/components/TableContainer";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { urls } from "~/config/urls";
import { useDateFromNow } from "~/renderer/hooks/useDateFormatter";
import { tronUI } from "../tronUI";

const Wrapper = styled(Box).attrs(() => ({
  p: 3,
}))`
  border-radius: 4px;
  justify-content: space-between;
  align-items: center;
`;
const TRON_NAME = getCryptoCurrencyById("tron").name;

const Delegation = ({
  accountUUID,
  tronVotes,
}: {
  accountUUID: CoinUIAccountProps["accountUUID"];
  tronVotes: TronVotes;
}) => {
  const canEarn = useCoinUIHost().useCanEarn(accountUUID);
  const openStaking = tronUI.useOpenStaking();
  const stakingUrl = useLocalizedUrl(urls.stakingTron);
  const {
    tronPower,
    votes: formattedVotes,
    totalVotesUsed,
    unwithdrawnReward: formattedUnwidthDrawnReward,
    hasRewards,
    durationDays: duration,
    nextRewardDate,
  } = tronVotes;
  const hasVotes = formattedVotes.length > 0;
  const formattedNextRewardDate = useDateFromNow(nextRewardDate);
  const startEarning = () => openStaking(accountUUID, "stake");
  const voteOnClick = () => openStaking(accountUUID, "vote");
  const claimOnClick = () => openStaking(accountUUID, "claim");
  const canClaimRewards = hasRewards && !formattedNextRewardDate;
  return (
    <TableContainer mb={6}>
      <TableHeader
        title={<Trans i18nKey="tron.voting.header" />}
        titleProps={{
          "data-e2e": "title_Delegation",
        }}
      >
        {tronPower > 0 && formattedVotes.length > 0 ? (
          <Button small color="primary.c80" onClick={() => voteOnClick()} mr={2}>
            <Box horizontal flow={1} alignItems="center">
              <Vote size={12} />
              <Box>
                <Trans
                  i18nKey={
                    hasVotes ? "tron.voting.emptyState.voteExisting" : "tron.voting.emptyState.vote"
                  }
                />
              </Box>
            </Box>
          </Button>
        ) : null}
        {formattedVotes.length > 0 || canClaimRewards ? (
          <ToolTip
            content={
              !canClaimRewards ? (
                hasRewards && formattedNextRewardDate ? (
                  <Trans
                    i18nKey="tron.voting.nextRewardsDate"
                    values={{
                      date: formattedNextRewardDate,
                    }}
                  />
                ) : (
                  <Trans i18nKey="tron.voting.noRewards" />
                )
              ) : null
            }
          >
            <Button
              onClick={() => claimOnClick()}
              color="primary.c80"
              disabled={!hasRewards || !canClaimRewards}
              small
            >
              <Box horizontal flow={1} alignItems="center">
                <ClaimRewards size={12} />
                <Box>
                  <Trans
                    i18nKey={
                      hasRewards ? "tron.voting.claimAvailableRewards" : "tron.voting.claimRewards"
                    }
                    values={{
                      amount: formattedUnwidthDrawnReward,
                    }}
                  />
                </Box>
              </Box>
            </Button>
          </ToolTip>
        ) : null}
      </TableHeader>
      {tronPower > 0 && formattedVotes.length > 0 ? (
        <>
          <Header />
          {formattedVotes.map(({ name, address, voteCount, isSR, explorerUrl }, index) => (
            <Row
              key={index}
              name={name}
              address={address}
              amount={voteCount}
              isSR={isSR}
              duration={
                duration ? (
                  <Trans
                    i18nKey="delegation.durationDays"
                    count={duration}
                    values={{
                      count: duration,
                    }}
                  />
                ) : (
                  <Trans i18nKey="delegation.durationJustStarted" />
                )
              }
              percentTP={String(Math.round(100 * Number((voteCount * 1e2) / tronPower)) / 100)}
              explorerUrl={explorerUrl}
            />
          ))}
          <Footer
            total={tronPower}
            used={totalVotesUsed}
            disabled={!canEarn}
            onClick={startEarning}
          />
        </>
      ) : (
        <Wrapper horizontal>
          <Box
            style={{
              maxWidth: "65%",
            }}
          >
            <Text ff="Inter|Medium|SemiBold" color="neutral.c70" fontSize={4}>
              <Trans
                i18nKey={
                  tronPower > 0
                    ? "tron.voting.emptyState.votesDesc"
                    : "tron.voting.emptyState.description"
                }
                values={{
                  name: TRON_NAME,
                }}
              />
            </Text>
            <Box mt={2}>
              <LinkWithExternalIcon
                label={<Trans i18nKey="tron.voting.emptyState.info" />}
                onClick={() => openURL(stakingUrl)}
              />
            </Box>
          </Box>
          <Box>
            <Button primary small disabled={!canEarn} onClick={startEarning}>
              <Box horizontal flow={1} alignItems="center">
                <IconChartLine size={12} />
                <Box>
                  <Trans
                    i18nKey={tronPower > 0 ? "tron.voting.emptyState.vote" : "delegation.title"}
                  />
                </Box>
              </Box>
            </Button>
          </Box>
        </Wrapper>
      )}
    </TableContainer>
  );
};
const Votes = (props: CoinUIAccountProps) => {
  const tronVotes = tronUI.useTronVotes(props);
  return tronVotes ? <Delegation accountUUID={props.accountUUID} tronVotes={tronVotes} /> : null;
};

export default Votes;

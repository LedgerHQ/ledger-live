import React from "react";
import { useTranslation } from "react-i18next";
import {
  ListItem,
  ListItemContent,
  ListItemContentRow,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import {
  getCurrentVoteDelegation,
  isVoteAlreadyInForce,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { TrackScreen } from "@shared/analytics-react";
import { GOVERNANCE_PROPERTIES, trackGovernanceButton } from "../governanceAnalytics";
import { StepScreen } from "./components/StepScreen";
import type { VoteTarget } from "./types";

type PredefinedVoteTarget = Exclude<VoteTarget, { type: "drep" }>;

const VOTE_TARGETS: readonly PredefinedVoteTarget[] = [
  { type: "abstain" },
  { type: "noConfidence" },
];

type Props = Readonly<{
  account: CardanoAccount;
  onSelect: (voteTarget: VoteTarget) => void;
  onSelectDRep: () => void;
  onClose: () => void;
}>;

export function SelectVoteTarget({ account, onSelect, onSelectDRep, onClose }: Props) {
  const { t } = useTranslation();
  const current = getCurrentVoteDelegation(account.cardanoResources.delegation);

  const onClick = (voteTarget: PredefinedVoteTarget) => {
    trackGovernanceButton("Vote delegation target", "Select target", voteTarget);
    onSelect(voteTarget);
  };

  const onClickDRep = () => {
    trackGovernanceButton("Vote delegation target", "Select target", { type: "drep" });
    onSelectDRep();
  };

  const isDRepCurrent = current.type === "drep" && isVoteAlreadyInForce(account, current);

  return (
    <StepScreen title={t("cardano.voteDelegation.flow.select.title")} onClose={onClose}>
      <TrackScreen category="Vote delegation" name="Target" {...GOVERNANCE_PROPERTIES} />
      <div className="-mx-8 flex flex-col">
        <ListItem onClick={onClickDRep} data-testid="cardano-vote-target-drep">
          <ListItemLeading>
            <ListItemContent>
              <ListItemContentRow>
                <ListItemTitle>{t("cardano.voteDelegation.flow.select.dRep")}</ListItemTitle>
                {isDRepCurrent ? (
                  <Tag size="sm" label={t("cardano.voteDelegation.flow.select.current")} />
                ) : null}
              </ListItemContentRow>
              <ListItemDescription>
                {t("cardano.voteDelegation.flow.select.dRepDescription")}
              </ListItemDescription>
            </ListItemContent>
          </ListItemLeading>
          <ListItemTrailing>
            <ChevronRight size={20} />
          </ListItemTrailing>
        </ListItem>
        {VOTE_TARGETS.map(voteTarget => {
          const isCurrent = voteTarget.type === current.type;

          return (
            <ListItem
              key={voteTarget.type}
              disabled={isCurrent}
              onClick={() => onClick(voteTarget)}
              data-testid={`cardano-vote-target-${voteTarget.type}`}
            >
              <ListItemLeading>
                <ListItemContent>
                  <ListItemContentRow>
                    <ListItemTitle>{t(`cardano.voteTarget.${voteTarget.type}`)}</ListItemTitle>
                    {isCurrent ? (
                      <Tag size="sm" label={t("cardano.voteDelegation.flow.select.current")} />
                    ) : null}
                  </ListItemContentRow>
                  <ListItemDescription>
                    {t(`cardano.voteDelegation.${voteTarget.type}Description`)}
                  </ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
            </ListItem>
          );
        })}
      </div>
    </StepScreen>
  );
}

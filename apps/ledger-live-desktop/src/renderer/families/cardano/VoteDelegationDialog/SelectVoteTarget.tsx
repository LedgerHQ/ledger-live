import React from "react";
import { useTranslation } from "react-i18next";
import {
  ListItem,
  ListItemContent,
  ListItemContentRow,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { getCurrentVoteDelegation } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { TrackScreen } from "@shared/analytics-react";
import { GOVERNANCE_PROPERTIES, trackGovernanceButton } from "../governanceAnalytics";
import { StepScreen } from "./components/StepScreen";
import type { PredefinedVoteTarget } from "./types";

const VOTE_TARGETS: readonly PredefinedVoteTarget[] = [
  { type: "abstain" },
  { type: "noConfidence" },
];

type Props = Readonly<{
  account: CardanoAccount;
  onSelect: (voteTarget: PredefinedVoteTarget) => void;
  onClose: () => void;
}>;

export function SelectVoteTarget({ account, onSelect, onClose }: Props) {
  const { t } = useTranslation();
  const current = getCurrentVoteDelegation(account.cardanoResources.delegation);

  const onClick = (voteTarget: PredefinedVoteTarget) => {
    trackGovernanceButton("Vote delegation target", "Select target", voteTarget);
    onSelect(voteTarget);
  };

  return (
    <StepScreen title={t("cardano.voteDelegation.flow.select.title")} onClose={onClose}>
      <TrackScreen category="Vote delegation" name="Target" {...GOVERNANCE_PROPERTIES} />
      <div className="-mx-8 flex flex-col">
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

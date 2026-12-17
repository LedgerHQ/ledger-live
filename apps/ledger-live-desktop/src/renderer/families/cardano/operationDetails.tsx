import React from "react";
import { Trans } from "react-i18next";
import type {
  CardanoAccount,
  CardanoOperation,
} from "@ledgerhq/live-common/families/cardano/types";
import { useDRepName } from "@ledgerhq/live-common/families/cardano/react";
import CopyWithFeedback from "~/renderer/components/CopyWithFeedback";
import { SplitAddress } from "~/renderer/components/OperationsList/AddressCell";
import { OperationDetailsExtra as DefaultOperationDetailsExtra } from "~/renderer/drawers/OperationDetails";
import {
  GradientHover,
  HashContainer,
  OpDetailsData,
  OpDetailsSection,
  OpDetailsTitle,
} from "~/renderer/drawers/OperationDetails/styledComponents";
import type { OperationDetailsExtraProps } from "../types";

type VoteTarget = NonNullable<CardanoOperation["extra"]["voteTarget"]>;

const FIXED_VOTE_TARGET_KEYS = {
  abstain: "cardano.voteTarget.abstain",
  noConfidence: "cardano.voteTarget.noConfidence",
} as const;

const VoteTargetValue = ({
  voteTarget,
  dRepName,
}: {
  readonly voteTarget: VoteTarget;
  readonly dRepName: string | undefined;
}) =>
  voteTarget.type === "drep" ? (
    <>
      {dRepName && (
        <OpDetailsData data-testid="operation-vote-target-name">{dRepName}</OpDetailsData>
      )}
      <OpDetailsData>
        <HashContainer data-testid="operation-vote-target">
          <SplitAddress value={voteTarget.dRepId} />
        </HashContainer>
        <GradientHover>
          <CopyWithFeedback text={voteTarget.dRepId} />
        </GradientHover>
      </OpDetailsData>
    </>
  ) : (
    <OpDetailsData data-testid="operation-vote-target">
      <Trans i18nKey={FIXED_VOTE_TARGET_KEYS[voteTarget.type]} />
    </OpDetailsData>
  );

const OperationDetailsExtra = (
  props: Readonly<OperationDetailsExtraProps<CardanoAccount, CardanoOperation>>,
) => {
  const voteTarget = props.operation.extra?.voteTarget;
  const dRepName = useDRepName(
    props.account.currency,
    voteTarget?.type === "drep" ? voteTarget.dRepId : undefined,
  );
  return (
    <>
      {voteTarget && (
        <OpDetailsSection>
          <OpDetailsTitle>
            <Trans i18nKey="operationDetails.extra.voteDelegatedTo" />
          </OpDetailsTitle>
          <VoteTargetValue voteTarget={voteTarget} dRepName={dRepName} />
        </OpDetailsSection>
      )}
      <DefaultOperationDetailsExtra {...props} />
    </>
  );
};

export default {
  OperationDetailsExtra,
};

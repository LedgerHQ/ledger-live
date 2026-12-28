import React from "react";
import omit from "lodash/omit";
import { getClaimedRewards } from "@ledgerhq/live-common/families/cardano/drep";
import { Trans } from "react-i18next";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountLike } from "@ledgerhq/types-live";
import type {
  CardanoAccount,
  CardanoOperation,
} from "@ledgerhq/live-common/families/cardano/types";
import { useDRepName } from "@ledgerhq/live-common/families/cardano/react";
import CopyWithFeedback from "~/renderer/components/CopyWithFeedback";
import Discreet from "~/renderer/components/Discreet";
import Ellipsis from "~/renderer/components/Ellipsis";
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
    <div className="flex flex-1 flex-col" data-testid="operation-vote-target-drep">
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
    </div>
  ) : (
    <OpDetailsData data-testid="operation-vote-target">
      <Trans i18nKey={FIXED_VOTE_TARGET_KEYS[voteTarget.type]} />
    </OpDetailsData>
  );

// The drawer also passes the token accounts of a Cardano account, typed as an Account.
const mainCurrencyOf = (account: AccountLike) =>
  account.type === "Account"
    ? account.currency
    : getCryptoCurrencyById(account.token.parentCurrencyId);

const OperationDetailsExtra = (
  props: Readonly<OperationDetailsExtraProps<CardanoAccount, CardanoOperation>>,
) => {
  const voteTarget = props.operation.extra?.voteTarget;
  const dRepName = useDRepName(
    mainCurrencyOf(props.account),
    voteTarget?.type === "drep" ? voteTarget.dRepId : undefined,
  );
  const claimed = getClaimedRewards(props.operation);
  // The claim has its own row, so the generic "rewards" one is left out.
  const operation =
    claimed === undefined
      ? props.operation
      : { ...props.operation, extra: omit(props.operation.extra, "rewards") };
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
      {claimed !== undefined && (
        <OpDetailsSection>
          <OpDetailsTitle>
            <Trans i18nKey="cardano.claimRewards.operationType" />
          </OpDetailsTitle>
          <OpDetailsData data-testid="operation-claimed-rewards">
            <Discreet>
              <Ellipsis>{claimed}</Ellipsis>
            </Discreet>
          </OpDetailsData>
        </OpDetailsSection>
      )}
      <DefaultOperationDetailsExtra {...props} operation={operation} />
    </>
  );
};

const getTypeOverride = (operation: CardanoOperation) => {
  const amount = getClaimedRewards(operation);
  return amount === undefined
    ? undefined
    : { i18nKey: "cardano.claimRewards.operationType", amount };
};

export default {
  OperationDetailsExtra,
  getTypeOverride,
};

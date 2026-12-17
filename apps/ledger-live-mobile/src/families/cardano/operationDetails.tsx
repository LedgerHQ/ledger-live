import React from "react";
import type { AccountLike, OperationType } from "@ledgerhq/types-live";
import type { CardanoOperation } from "@ledgerhq/live-common/families/cardano/types";
import { useTranslation } from "~/context/Locale";
import Section from "~/screens/OperationDetails/Section";
import DefaultOperationDetailsExtra from "~/screens/OperationDetails/Extra";

const FIXED_VOTE_TARGET_KEYS = {
  abstain: "cardano.voteTarget.abstain",
  noConfidence: "cardano.voteTarget.noConfidence",
} as const;

type Props = Readonly<{
  type: OperationType;
  account: AccountLike;
  operation: CardanoOperation;
}>;

function OperationDetailsExtra({ operation }: Props) {
  const { t } = useTranslation();
  const { voteTarget, ...extra } = operation.extra ?? {};

  return (
    <>
      {voteTarget && (
        <Section
          title={t("operationDetails.extra.voteDelegatedTo")}
          value={
            voteTarget.type === "drep"
              ? voteTarget.dRepId
              : t(FIXED_VOTE_TARGET_KEYS[voteTarget.type])
          }
        />
      )}
      <DefaultOperationDetailsExtra operation={{ ...operation, extra }} />
    </>
  );
}

export default {
  OperationDetailsExtra,
};

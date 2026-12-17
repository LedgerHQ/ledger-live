import React from "react";
import type { AccountLike, OperationType } from "@ledgerhq/types-live";
import type { CardanoOperation } from "@ledgerhq/live-common/families/cardano/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useDRepName } from "@ledgerhq/live-common/families/cardano/react";
import { useTranslation } from "~/context/Locale";
import LText from "~/components/LText";
import Section, { styles } from "~/screens/OperationDetails/Section";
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

function OperationDetailsExtra({ account, operation }: Props) {
  const { t } = useTranslation();
  const { voteTarget, ...extra } = operation.extra ?? {};
  const currency =
    account.type === "Account"
      ? account.currency
      : getCryptoCurrencyById(account.token.parentCurrencyId);
  const dRepName = useDRepName(
    currency,
    voteTarget?.type === "drep" ? voteTarget.dRepId : undefined,
  );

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
        >
          {voteTarget.type === "drep" && dRepName ? (
            <>
              <LText style={styles.value} semiBold selectable testID="operation-vote-target-name">
                {dRepName}
              </LText>
              <LText style={styles.value} semiBold selectable>
                {voteTarget.dRepId}
              </LText>
            </>
          ) : undefined}
        </Section>
      )}
      <DefaultOperationDetailsExtra operation={{ ...operation, extra }} />
    </>
  );
}

export default {
  OperationDetailsExtra,
};

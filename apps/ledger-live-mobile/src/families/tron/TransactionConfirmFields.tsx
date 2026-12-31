import invariant from "invariant";
import React from "react";
import { StyleSheet } from "react-native";
import { Trans, useTranslation } from "~/context/Locale";
import { getMainAccount } from "@ledgerhq/live-common/account/index";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import {
  formatVotes,
  useTronSuperRepresentatives,
  useVoteNames,
} from "@ledgerhq/live-common/families/tron/react";
import { useTheme } from "@react-navigation/native";
import { DataRow, HeaderRow, ValidatorField } from "~/components/ValidateOnDeviceDataRow";
import LText from "~/components/LText";
import Info from "~/icons/Info";
import { useSettings } from "~/hooks";

const styles = StyleSheet.create({
  infoText: {
    textAlign: "left",
    marginLeft: 8,
  },
  text: {
    fontSize: 14,
    flex: 1,
    textAlign: "right",
  },
});

const Warning = ({ transaction }: { transaction: Transaction }) => {
  const { colors } = useTheme();
  invariant(transaction.family === "tron", "tron transaction");

  switch (transaction.mode) {
    case "claimReward":
    case "unfreeze":
    case "freeze":
    case "legacyUnfreeze":
    case "unDelegateResource":
    case "withdrawExpireUnfreeze":
      return (
        <DataRow>
          <Info size={22} color={colors.live} />
          <LText semiBold style={[styles.text, styles.infoText]} color="live" numberOfLines={2}>
            <Trans
              i18nKey={`ValidateOnDevice.infoWording.${transaction.mode}`}
              values={{
                resource: (transaction.familySpecificData?.resource || "").toLowerCase(),
              }}
            />
          </LText>
        </DataRow>
      );

    default:
      return null;
  }
};

const TronResourceField = ({ transaction }: { transaction: Transaction }) => {
  invariant(transaction.family === "tron", "tron transaction");
  const resource = transaction.familySpecificData?.resource;
  return (
    resource && (
      <DataRow label="Resource">
        <LText semiBold style={styles.text}>
          {resource.slice(0, 1).toUpperCase() + resource.slice(1).toLowerCase()}
        </LText>
      </DataRow>
    )
  );
};

function TronVotesField({
  account,
  parentAccount,
  transaction,
}: {
  account: AccountLike;
  parentAccount: Account | undefined | null;
  transaction: Transaction;
}) {
  invariant(transaction.family === "tron", "tron transaction");
  const { t } = useTranslation();
  const { locale } = useSettings();
  const votes = transaction.familySpecificData?.votes;
  const { id: currencyId } = getMainAccount(account, parentAccount).currency;
  const sp = useTronSuperRepresentatives(currencyId);
  // A just-cast StakeKit vote reaches the confirm screen without a name; a synced one is returned
  // untouched. Mirrors `operationDetails.tsx:OperationDetailsVotes` so both screens name the same vote.
  const namedVotes = useVoteNames(currencyId, votes);
  const formattedVotes = namedVotes && namedVotes.length > 0 ? formatVotes(namedVotes, sp) : null;
  return formattedVotes ? (
    <>
      <HeaderRow label={t("ValidateOnDevice.name")} value={t("ValidateOnDevice.votes")} />

      {formattedVotes.map(({ address, voteCount, name }, i) => (
        <ValidatorField
          address={address}
          name={name ?? address}
          amount={voteCount.toLocaleString(locale)}
          key={`${address}-${i}`}
        />
      ))}
    </>
  ) : null;
}

const fieldComponents = {
  "tron.resource": TronResourceField,
  "tron.votes": TronVotesField,
};
export default {
  fieldComponents,
  warning: Warning,
  disableFees: () => true,
};

import React from "react";
import { isCardanoDialogParams } from "./cardanoDialog";
import type { CardanoFamily } from "./types";
import VoteDelegationDialog from "./VoteDelegationDialog";

const AccountDialogs: NonNullable<CardanoFamily["AccountDialog"]> = ({
  account,
  params,
  onClose,
}) => {
  if (account.type !== "Account" || !isCardanoDialogParams(params)) return null;

  return <VoteDelegationDialog account={account} onClose={onClose} />;
};

export default AccountDialogs;

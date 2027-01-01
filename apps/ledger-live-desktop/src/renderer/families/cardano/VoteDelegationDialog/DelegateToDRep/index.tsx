import React, { useState } from "react";
import type { DRep } from "@ledgerhq/live-common/families/cardano/drep";
import { useDRepList } from "@ledgerhq/live-common/families/cardano/react";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { trackGovernanceButton } from "../../governanceAnalytics";
import { ReviewVoteDelegation } from "../ReviewVoteDelegation";
import type { VoteTarget } from "../types";
import { SelectDRep } from "./SelectDRep";

type Props = Readonly<{
  account: CardanoAccount;
  onBack: () => void;
  onClose: () => void;
}>;

/** Holds the list above the review, so that going back keeps the search and the loaded rows. */
export function DelegateToDRep({ account, onBack, onClose }: Props) {
  const list = useDRepList(account.currency);
  const [selected, setSelected] = useState<{ voteTarget: VoteTarget; name?: string }>();

  const onSelect = ({ dRepId, name }: DRep) => {
    trackGovernanceButton("Vote delegation DRep", "Select DRep", { type: "drep" });
    setSelected({ voteTarget: { type: "drep", dRepId }, name });
  };

  if (selected) {
    return (
      <ReviewVoteDelegation
        account={account}
        voteTarget={selected.voteTarget}
        dRepName={selected.name}
        onBack={() => setSelected(undefined)}
        onClose={onClose}
      />
    );
  }

  return (
    <SelectDRep
      account={account}
      list={list}
      onSelect={onSelect}
      onBack={onBack}
      onClose={onClose}
    />
  );
}

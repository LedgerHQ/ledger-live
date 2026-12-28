import React, { useState } from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { DelegateToDRep } from "./DelegateToDRep";
import { ReviewVoteDelegation } from "./ReviewVoteDelegation";
import { SelectVoteTarget } from "./SelectVoteTarget";
import type { VoteTarget } from "./types";

type Props = Readonly<{
  account: CardanoAccount;
  onClose: () => void;
}>;

export default function VoteDelegationDialog({ account, onClose }: Props) {
  const [voteTarget, setVoteTarget] = useState<VoteTarget>();
  const [isChoosingDRep, setIsChoosingDRep] = useState(false);
  const isDeviceBlocked = useDeviceBlocked();

  const close = () => {
    if (!isDeviceBlocked) onClose();
  };

  const renderStep = () => {
    if (isChoosingDRep) {
      return (
        <DelegateToDRep account={account} onBack={() => setIsChoosingDRep(false)} onClose={close} />
      );
    }
    if (voteTarget) {
      return (
        <ReviewVoteDelegation
          account={account}
          voteTarget={voteTarget}
          onBack={() => setVoteTarget(undefined)}
          onClose={close}
        />
      );
    }
    return (
      <SelectVoteTarget
        account={account}
        onSelect={setVoteTarget}
        onSelectDRep={() => setIsChoosingDRep(true)}
        onClose={close}
      />
    );
  };

  return (
    <Dialog animated open onOpenChange={open => !open && close()}>
      <DialogContent aria-describedby={undefined}>
        <DialogBackgroundToneProvider>{renderStep()}</DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
}

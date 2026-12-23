import React, { useState } from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { ReviewVoteDelegation } from "./ReviewVoteDelegation";
import { SelectVoteTarget } from "./SelectVoteTarget";
import type { PredefinedVoteTarget } from "./types";

type Props = Readonly<{
  account: CardanoAccount;
  onClose: () => void;
}>;

export default function VoteDelegationDialog({ account, onClose }: Props) {
  const [voteTarget, setVoteTarget] = useState<PredefinedVoteTarget>();
  const isDeviceBlocked = useDeviceBlocked();

  const close = () => {
    if (!isDeviceBlocked) onClose();
  };

  return (
    <Dialog animated open onOpenChange={open => !open && close()}>
      <DialogContent aria-describedby={undefined}>
        <DialogBackgroundToneProvider>
          {voteTarget ? (
            <ReviewVoteDelegation
              account={account}
              voteTarget={voteTarget}
              onBack={() => setVoteTarget(undefined)}
              onClose={close}
            />
          ) : (
            <SelectVoteTarget account={account} onSelect={setVoteTarget} onClose={close} />
          )}
        </DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
}

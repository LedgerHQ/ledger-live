import React from "react";
import type { AccountCompletionJobState } from "@devtools/bindings";
import { useCompleteAccountsView } from "@features/platform-intent-complete-accounts";
import { LoadingContent } from "LLD/components/DeviceIntentExecutor/components/DeviceGenericStates/LoadingContent";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";

type AccountCompletionComponentLWDProps = Readonly<{
  jobState: AccountCompletionJobState | undefined;
  extraProps: undefined;
  onClose: () => void;
}>;

export function AccountCompletionComponentLWD({ jobState }: AccountCompletionComponentLWDProps) {
  const view = useCompleteAccountsView(jobState);
  return (
    <>
      {/* Closing now would leave the device call running and its approval pending. */}
      {view.lockWhileApproving ? <DeviceBlocker /> : null}
      <LoadingContent title={view.title} testID={view.testID} />
    </>
  );
}

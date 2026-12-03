import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  type AccountCompletionEvent,
  type CompleteAccounts,
  type CompletionStates,
} from "@features/platform-account-discovery/descriptor";
import {
  createIntent,
  isDeviceDisconnectedError,
  type DeviceConnectionResult,
  type Intent,
} from "@features/platform-device-intent";
import { createCompleteAccountsIntentDefinition } from "@features/platform-intent-complete-accounts";
import {
  type ScanAccountsIntentInput,
  type ScanAccountsIntentJobState,
  type ScanAccountsIntentResult,
} from "@features/platform-intent-scan-accounts";
import { unsettled } from "../logic/addAccountPlan";
import { CompleteAccountsIntentView } from "./CompleteAccountsIntentView";
import type { CompleteAccountsIntentExtra } from "./CompleteAccountsIntentView.types";

type JobState = ScanAccountsIntentJobState<AccountCompletionEvent>;

export type CompleteIntent = Intent<
  JobState,
  ScanAccountsIntentInput<AccountCompletionEvent>,
  CompleteAccountsIntentExtra,
  ScanAccountsIntentResult<AccountCompletionEvent>
>;

export function createCompleteIntent({
  asked,
  states,
  complete,
  onProgress,
  onFinished,
  onFailed,
}: {
  readonly asked: readonly AccountDescriptor[];
  readonly states: { readonly current: CompletionStates };
  readonly complete: (connection: DeviceConnectionResult) => CompleteAccounts;
  readonly onProgress: (prompted: readonly AccountDescriptor[], jobState: JobState) => void;
  readonly onFinished: (jobState: JobState) => void;
  readonly onFailed: (error: unknown) => void;
}): CompleteIntent {
  let prompted = asked;
  const input: ScanAccountsIntentInput<AccountCompletionEvent> = {
    startScan: connection => {
      prompted = unsettled(asked, states.current);
      return complete(connection)(prompted);
    },
  };

  return createIntent(
    {
      ...createCompleteAccountsIntentDefinition<AccountCompletionEvent>(),
      component: CompleteAccountsIntentView,
    },
    input,
    {
      onJobStateChanged: (jobState: JobState) => {
        onProgress(prompted, jobState);
        if (jobState.type === "scanning") return;
        onFinished(jobState);
      },
      onJobError: error => {
        if (isDeviceDisconnectedError(error)) return;
        onFailed(error);
      },
    },
  );
}

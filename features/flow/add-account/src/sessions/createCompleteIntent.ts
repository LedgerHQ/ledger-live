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
  readonly onFinished: (events: readonly AccountCompletionEvent[]) => void;
  readonly onFailed: (error: unknown) => void;
}): CompleteIntent {
  let prompted = asked;
  const input: ScanAccountsIntentInput<AccountCompletionEvent> = {
    startScan: connection => {
      prompted = unsettled(asked, states.current);
      return complete(connection)(prompted);
    },
  };

  let settled = false;
  let result: readonly AccountCompletionEvent[] | undefined;
  let error: unknown;
  const finish = (events: readonly AccountCompletionEvent[]) => {
    if (settled) return;
    settled = true;
    onFinished(events);
  };
  const fail = (failure: unknown) => {
    if (settled) return;
    settled = true;
    onFailed(failure);
  };

  return createIntent(
    {
      ...createCompleteAccountsIntentDefinition<AccountCompletionEvent>(),
      component: CompleteAccountsIntentView,
    },
    input,
    {
      onResult: events => {
        result = events;
      },
      onJobStateChanged: (jobState: JobState) => {
        if (jobState.type === "scanning") {
          onProgress(prompted, jobState);
          return;
        }
        if (jobState.type === "error") error = jobState.error;
      },
      onJobComplete: () => {
        if (error !== undefined) fail(error);
        else finish(result ?? []);
      },
      onJobError: failure => {
        if (isDeviceDisconnectedError(failure)) return;
        fail(failure);
      },
    },
  );
}

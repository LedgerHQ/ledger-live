import { defer, tap } from "rxjs";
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
  readonly onProgress: (
    prompted: readonly AccountDescriptor[],
    events: readonly AccountCompletionEvent[],
  ) => void;
  readonly onFinished: (events: readonly AccountCompletionEvent[]) => void;
  readonly onFailed: (error: unknown) => void;
}): CompleteIntent {
  let failure: unknown;
  const input: ScanAccountsIntentInput<AccountCompletionEvent> = {
    startScan: connection => {
      const prompted = unsettled(asked, states.current);
      const received: AccountCompletionEvent[] = [];
      failure = undefined;
      return defer(() => complete(connection)(prompted)).pipe(
        tap({
          next: event => {
            received.push(event);
            onProgress(prompted, [...received]);
          },
          error: reason => {
            if (!isDeviceDisconnectedError(reason)) failure = reason;
          },
        }),
      );
    },
  };

  let settled = false;
  let result: readonly AccountCompletionEvent[] | undefined;
  const finish = (events: readonly AccountCompletionEvent[]) => {
    if (settled) return;
    settled = true;
    onFinished(events);
  };
  const fail = (reason: unknown) => {
    if (settled) return;
    settled = true;
    onFailed(reason);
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
      onJobComplete: () => {
        if (failure !== undefined) fail(failure);
        else finish(result ?? []);
      },
      onJobError: reason => {
        if (isDeviceDisconnectedError(reason)) return;
        fail(reason);
      },
    },
  );
}

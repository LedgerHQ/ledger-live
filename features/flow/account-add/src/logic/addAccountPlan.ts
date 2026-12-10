import type { AccountContext } from "@domain/entity-account-context";
import { accountDescriptorKey, type AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  isSettled,
  splitSelection,
  type CompletionStates,
  type DiscoveredAccount,
  type NeedsCompletion,
} from "@features/platform-account-discovery/descriptor";
import { freshAccounts, scanDeadEnd, type FoundAccount } from "./addAccountJourney";

export type SelectedDiscoveredAccount = {
  readonly descriptor: AccountDescriptor;
  readonly context?: AccountContext;
};

const REGION_RESTRICTED = "CurrencyRegionRestrictedError";

export function isRegionRestricted(error: unknown): boolean {
  return errorName(error) === REGION_RESTRICTED;
}

export function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(errorName(error) ?? "Add account failed");
}

export function askAgain(
  states: CompletionStates,
  asked: readonly AccountDescriptor[],
): CompletionStates {
  const keys = new Set(asked.map(descriptor => accountDescriptorKey(descriptor)));
  return new Map(
    [...states].filter(([key, state]) => !(keys.has(key) && state.type === "refused")),
  );
}

export function unsettled(
  asked: readonly AccountDescriptor[],
  states: CompletionStates,
): readonly AccountDescriptor[] {
  return asked.filter(descriptor => !isSettled(states.get(accountDescriptorKey(descriptor))));
}

export type ContinuationPlan = {
  readonly toComplete: readonly AccountDescriptor[];
  readonly toAdd: readonly SelectedDiscoveredAccount[];
};

export function continuationPlan(
  selected: readonly DiscoveredAccount[],
  needsCompletion: NeedsCompletion,
  states: CompletionStates,
): ContinuationPlan {
  const split = splitSelection(selected, needsCompletion);
  const toComplete = split.needsComplete
    .filter(account => contextOf(states, account.descriptor) === undefined)
    .map(account => account.descriptor);
  const toAdd = [
    ...split.ready.map(({ descriptor }) => ({ descriptor })),
    ...split.needsComplete.flatMap(account => {
      const context = contextOf(states, account.descriptor);
      return context ? [{ descriptor: account.descriptor, context }] : [];
    }),
  ];
  return { toComplete, toAdd };
}

export function accountsToPersist(plan: ContinuationPlan): readonly SelectedDiscoveredAccount[] {
  if (plan.toComplete.length > 0) return [];
  return plan.toAdd;
}

export function completionFailure(
  selected: readonly AccountDescriptor[],
  states: CompletionStates,
): Error | undefined {
  for (const descriptor of selected) {
    const state = states.get(accountDescriptorKey(descriptor));
    if (state?.type === "failed") return state.error;
  }
  return undefined;
}

export function asDiscovered(account: FoundAccount<AccountDescriptor>): DiscoveredAccount {
  return {
    descriptor: account.descriptor,
    candidate: account.candidate,
    existence: account.existence,
  };
}

export type ScanNotice = "nothing-to-add" | "already-empty" | "region-restricted" | "scan-failed";

export type ScanOutcome = "nothing_to_add" | "already_empty_account" | "region_restricted";

export type SettledScan =
  | { readonly type: "choose" }
  | { readonly type: "succeed"; readonly outcome: ScanOutcome; readonly notice: ScanNotice }
  | { readonly type: "fail"; readonly error: unknown; readonly notice: "scan-failed" };

export function settleScan<Descriptor>(
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
  error: unknown,
): SettledScan {
  if (error !== undefined) {
    if (isRegionRestricted(error)) {
      return { type: "succeed", outcome: "region_restricted", notice: "region-restricted" };
    }
    return { type: "fail", error, notice: "scan-failed" };
  }
  if (freshAccounts(found, isHeld).length > 0) return { type: "choose" };
  const outcome = scanDeadEnd(found, isHeld);
  return {
    type: "succeed",
    outcome,
    notice: outcome === "already_empty_account" ? "already-empty" : "nothing-to-add",
  };
}

function contextOf(
  states: CompletionStates,
  descriptor: AccountDescriptor,
): AccountContext | undefined {
  const state = states.get(accountDescriptorKey(descriptor));
  return state?.type === "completed" ? state.context : undefined;
}

function errorName(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("name" in error)) return undefined;
  return typeof error.name === "string" ? error.name : undefined;
}

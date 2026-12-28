import type { AccountUUID } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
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
import { errorName, scanErrorKind, type ScanErrorKind } from "./scanError";

export type CannotAddReason = "NO_ASSOCIATED_ACCOUNTS" | "ALREADY_EMPTY_ACCOUNT";

export type SelectedDiscoveredAccount = {
  readonly descriptor: AccountDescriptor;
  readonly context?: AccountContext;
  /** Set when the user renamed the account before adding it. */
  readonly name?: string;
};

export function withNames(
  accounts: readonly SelectedDiscoveredAccount[],
  names: ReadonlyMap<AccountUUID, string>,
): readonly SelectedDiscoveredAccount[] {
  return accounts.map(account => {
    const name = names.get(computeAccountUUID(account.descriptor));
    return name ? { ...account, name } : account;
  });
}

export function isRegionRestricted(error: unknown): boolean {
  return scanErrorKind(error) === "region-restricted";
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

export function hasNewRefusal(before: CompletionStates, after: CompletionStates): boolean {
  const refused = (states: CompletionStates) =>
    [...states.values()].filter(state => state.type === "refused").length;
  return refused(after) > refused(before);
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

export type ScanFailureNotice =
  | "scan-failed"
  | "scan-server-error"
  | "scan-network-error"
  | "scan-unsupported-currency";

export type ScanNotice =
  | "nothing-to-add"
  | "already-empty"
  | "region-restricted"
  | "scan-unsupported-derivation"
  | ScanFailureNotice;

export function cannotAddReason(notice: ScanNotice): CannotAddReason | undefined {
  if (notice === "nothing-to-add") return "NO_ASSOCIATED_ACCOUNTS";
  if (notice === "already-empty") return "ALREADY_EMPTY_ACCOUNT";
  return undefined;
}

export type ScanOutcome =
  | "nothing_to_add"
  | "already_empty_account"
  | "region_restricted"
  | "unsupported";

export type SettledScan =
  | { readonly type: "choose" }
  | { readonly type: "succeed"; readonly outcome: ScanOutcome; readonly notice: ScanNotice }
  | { readonly type: "fail"; readonly error: unknown; readonly notice: ScanFailureNotice };

function failureNotice(
  kind: Exclude<ScanErrorKind, "region-restricted" | "unsupported-derivation">,
): ScanFailureNotice {
  switch (kind) {
    case "server":
      return "scan-server-error";
    case "network":
      return "scan-network-error";
    case "unsupported-currency":
      return "scan-unsupported-currency";
    case "unknown":
      return "scan-failed";
  }
}

export function settleScan<Descriptor>(
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
  error: unknown,
): SettledScan {
  if (error !== undefined) {
    const kind = scanErrorKind(error);
    if (kind === "region-restricted") {
      return { type: "succeed", outcome: "region_restricted", notice: "region-restricted" };
    }
    if (kind === "unsupported-derivation") {
      return { type: "succeed", outcome: "unsupported", notice: "scan-unsupported-derivation" };
    }
    return { type: "fail", error, notice: failureNotice(kind) };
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

import type { AccountUUID } from "@domain/entity-account";
import type { AccountStatus } from "@domain/entity-account-status";
import type { AccountCandidate } from "@domain/entity-derivation";

export type FoundAccount<Descriptor> = {
  readonly accountUUID: AccountUUID;
  readonly descriptor: Descriptor;
  readonly candidate: AccountCandidate;
  readonly status: AccountStatus;
};

export type AddAccountPhase = "scanning" | "selecting" | "completing" | "done";

export type AddAccountJourney<Descriptor> = {
  readonly phase: AddAccountPhase;
  readonly found: readonly FoundAccount<Descriptor>[];
  readonly selected: ReadonlySet<AccountUUID>;
  readonly attempt: number;
};

export function startJourney<Descriptor>(): AddAccountJourney<Descriptor> {
  return { phase: "scanning", found: [], selected: new Set(), attempt: 1 };
}

export function rescan<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
  nextAttempt: boolean,
): AddAccountJourney<Descriptor> {
  return {
    phase: "scanning",
    found: [],
    selected: new Set(),
    attempt: nextAttempt ? journey.attempt + 1 : journey.attempt,
  };
}

export function scanFinished<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
): AddAccountJourney<Descriptor> {
  return {
    ...journey,
    phase: "selecting",
    found,
    selected: freshSelection(freshAccounts(found, isHeld)),
  };
}

export function toggleSelected<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
  accountUUID: AccountUUID,
): AddAccountJourney<Descriptor> {
  const selected = new Set(journey.selected);
  if (selected.has(accountUUID)) selected.delete(accountUUID);
  else selected.add(accountUUID);
  return { ...journey, selected };
}

export function completing<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
): AddAccountJourney<Descriptor> {
  return { ...journey, phase: "completing" };
}

export function finished<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
): AddAccountJourney<Descriptor> {
  return { ...journey, phase: "done" };
}

export function freshAccounts<Descriptor>(
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
): readonly FoundAccount<Descriptor>[] {
  return found.filter(account => !isHeld(account.descriptor));
}

export function freshSelection<Descriptor>(
  accounts: readonly FoundAccount<Descriptor>[],
): ReadonlySet<AccountUUID> {
  return new Set(accounts.map(account => account.accountUUID));
}

export type ScanDeadEnd = "nothing_to_add" | "already_empty_account";

export function scanDeadEnd<Descriptor>(
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
): ScanDeadEnd {
  const heldUnused = found.some(account => isHeld(account.descriptor) && !account.status.used);
  return heldUnused ? "already_empty_account" : "nothing_to_add";
}

export function selectedFound<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
): readonly FoundAccount<Descriptor>[] {
  return journey.found.filter(account => journey.selected.has(account.accountUUID));
}

export function foundRowTitle(candidate: AccountCandidate): string {
  return `${candidate.index} · ${candidate.derivationMode}`;
}

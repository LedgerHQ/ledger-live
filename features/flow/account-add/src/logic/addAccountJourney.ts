import type { AccountUUID } from "@domain/entity-account";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { derivationFromPath } from "@domain/entity-derivation-mode";
import type { AccountCandidate } from "@features/platform-account-discovery";

export type FoundAccount<Descriptor> = {
  readonly accountUUID: AccountUUID;
  readonly descriptor: Descriptor;
  readonly candidate: AccountCandidate;
  readonly existence: AccountExistence;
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
  return heldEmptyAccount(found, isHeld) ? "already_empty_account" : "nothing_to_add";
}

export function heldEmptyAccount<Descriptor>(
  found: readonly FoundAccount<Descriptor>[],
  isHeld: (descriptor: Descriptor) => boolean,
): FoundAccount<Descriptor> | undefined {
  return found.find(account => isHeld(account.descriptor) && !account.existence.used);
}

export function selectedFound<Descriptor>(
  journey: AddAccountJourney<Descriptor>,
): readonly FoundAccount<Descriptor>[] {
  return journey.found.filter(account => journey.selected.has(account.accountUUID));
}

export function foundRowTitle(currency: CryptoCurrency, candidate: AccountCandidate): string {
  const derivation = derivationFromPath(currency, candidate.accountPath);
  const index = derivation?.index ?? candidate.index;
  return derivation?.tag ? `${index} · ${derivation.tag}` : `${index}`;
}

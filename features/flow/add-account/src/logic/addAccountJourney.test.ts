import type { AccountUUID } from "@domain/entity-account";
import type { AccountStatus } from "@domain/entity-account-status";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { candidateOf } from "@domain/entity-derivation";
import {
  foundRowTitle,
  freshAccounts,
  rescan,
  scanDeadEnd,
  scanFinished,
  startJourney,
  toggleSelected,
  type FoundAccount,
} from "./addAccountJourney";

const unused: AccountStatus = { used: false, gate: null };
const used: AccountStatus = { used: true, gate: null };
const bitcoin = mockCryptoCurrency();
const candidate = candidateOf(bitcoin, "native_segwit", 0);

function found(id: string, status: AccountStatus = unused): FoundAccount<{ id: string }> {
  return {
    accountUUID: id as AccountUUID,
    descriptor: { id },
    candidate,
    status,
  };
}

describe("the add account journey", () => {
  it("starts on the scan, on the first attempt", () => {
    expect(startJourney()).toEqual({
      phase: "scanning",
      found: [],
      selected: new Set(),
      attempt: 1,
    });
  });

  it("keeps the attempt while the operation is still open", () => {
    expect(rescan(startJourney(), false).attempt).toBe(1);
  });

  it("counts a new attempt once the operation has ended", () => {
    expect(rescan(startJourney(), true).attempt).toBe(2);
  });

  it("selects the accounts the wallet does not already hold", () => {
    const accounts = [found("fresh"), found("held")];
    const journey = scanFinished(
      startJourney<{ id: string }>(),
      accounts,
      account => account.id === "held",
    );

    expect(journey.phase).toBe("selecting");
    expect(journey.selected).toEqual(new Set(["fresh"]));
    expect(
      freshAccounts(accounts, account => account.id === "held").map(account => account.accountUUID),
    ).toEqual(["fresh"]);
  });

  it("toggles one account without touching the others", () => {
    const journey = scanFinished(
      startJourney<{ id: string }>(),
      [found("a"), found("b")],
      () => false,
    );

    expect(toggleSelected(journey, "b" as AccountUUID).selected).toEqual(new Set(["a"]));
  });

  it("calls an unused held account the empty account", () => {
    expect(scanDeadEnd([found("held", unused)], () => true)).toBe("already_empty_account");
  });

  it("calls a used held account nothing to add", () => {
    expect(scanDeadEnd([found("held", used)], () => true)).toBe("nothing_to_add");
  });

  it("calls an empty scan nothing to add", () => {
    expect(scanDeadEnd([], () => false)).toBe("nothing_to_add");
  });

  it("names a row by its index and derivation mode", () => {
    expect(foundRowTitle(candidateOf(bitcoin, "native_segwit", 2))).toBe("2 · native_segwit");
  });
});

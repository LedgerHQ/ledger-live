import type { AccountUUID } from "@domain/entity-account";
import type { AccountExistence } from "@domain/entity-account-existence";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { candidateOf } from "@features/platform-account-discovery/testing";
import {
  foundAccountName,
  freshAccounts,
  heldEmptyAccount,
  scanDeadEnd,
  scanFinished,
  startJourney,
  toggleSelected,
  type FoundAccount,
} from "./addAccountJourney";

const unused: AccountExistence = { used: false };
const used: AccountExistence = { used: true };
const bitcoin = mockCryptoCurrency();
const realBitcoin = getCryptoCurrencyById("bitcoin");
const candidate = candidateOf(bitcoin, "native_segwit", 0);

function found(id: string, existence: AccountExistence = unused): FoundAccount<{ id: string }> {
  return {
    accountUUID: id as AccountUUID,
    descriptor: { id },
    candidate,
    existence,
  };
}

describe("the add account journey", () => {
  it("starts on the scan with nothing found", () => {
    expect(startJourney()).toEqual({
      phase: "scanning",
      found: [],
      selected: new Set(),
    });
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
    expect(
      toggleSelected(toggleSelected(journey, "a" as AccountUUID), "a" as AccountUUID).selected,
    ).toEqual(new Set(["a", "b"]));
  });

  it("calls an unused held account the empty account", () => {
    expect(scanDeadEnd([found("held", unused)], () => true)).toBe("already_empty_account");
  });

  it("calls a used held account nothing to add", () => {
    expect(scanDeadEnd([found("held", used)], () => true)).toBe("nothing_to_add");
  });

  it("finds the first held account that is still empty", () => {
    const accounts = [found("used", used), found("empty", unused), found("fresh", unused)];

    expect(heldEmptyAccount(accounts, account => account.id !== "fresh")?.descriptor).toEqual({
      id: "empty",
    });
  });

  it("finds no empty account when none is held and empty", () => {
    expect(heldEmptyAccount([found("held", used), found("fresh")], () => false)).toBeUndefined();
  });

  it("calls an empty scan nothing to add", () => {
    expect(scanDeadEnd([], () => false)).toBe("nothing_to_add");
  });

  it("names a row after its currency and index, with the derivation tag of its path", () => {
    expect(foundAccountName(realBitcoin, candidateOf(realBitcoin, "native_segwit", 2))).toEqual({
      name: "Bitcoin 3",
      tag: "native segwit",
    });
    expect(foundAccountName(realBitcoin, candidateOf(realBitcoin, "taproot", 1))).toEqual({
      name: "Bitcoin 2",
      tag: "taproot",
    });
  });

  it("never shows a legacy scan-table key", () => {
    const ethereum = getCryptoCurrencyById("ethereum");

    expect(foundAccountName(ethereum, candidateOf(ethereum, "ethM", 0)).tag).not.toBe("ethM");
  });

  it("leaves the tag out when the path has none", () => {
    const solana = getCryptoCurrencyById("solana");

    expect(foundAccountName(solana, candidateOf(solana, "", 0))).toEqual({ name: "Solana 1" });
  });

  it("falls back to the scanned index when no derivation matches the path", () => {
    const ethereum = getCryptoCurrencyById("ethereum");

    expect(foundAccountName(ethereum, candidateOf(realBitcoin, "native_segwit", 3)).name).toBe(
      "Ethereum 4",
    );
  });
});

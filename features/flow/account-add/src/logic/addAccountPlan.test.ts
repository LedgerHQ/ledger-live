import type { AccountUUID } from "@domain/entity-account";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountExistence } from "@domain/entity-account-existence";
import { accountDescriptorKey } from "@domain/entity-account-descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { candidateOf } from "@features/platform-account-discovery/testing";
import { completionStates } from "@features/platform-account-discovery/descriptor";
import type { FoundAccount } from "./addAccountJourney";
import {
  accountsToPersist,
  asError,
  askAgain,
  hasNewRefusal,
  completionFailure,
  continuationPlan,
  isRegionRestricted,
  settleScan,
  unsettled,
} from "./addAccountPlan";

const unused: AccountExistence = { used: false };
const candidate = candidateOf(mockCryptoCurrency(), "native_segwit", 0);
const secret = { viewKey: "view-key-secret" };

function discovered(key: string) {
  return {
    descriptor: mockAddressAccountDescriptor({ key }),
    candidate,
    existence: unused,
  };
}

function found(id: string): FoundAccount<{ id: string }> {
  return {
    accountUUID: id as AccountUUID,
    descriptor: { id },
    candidate,
    existence: unused,
  };
}

describe("errors the flow can report", () => {
  it("keeps an Error as itself", () => {
    const error = new Error("boom");
    expect(asError(error)).toBe(error);
  });

  it("wraps a named object as an Error", () => {
    expect(asError({ name: "CurrencyRegionRestrictedError" }).message).toBe(
      "CurrencyRegionRestrictedError",
    );
  });

  it("falls back when the value has no name", () => {
    expect(asError(null).message).toBe("Add account failed");
  });
});

describe("what the scan settles as", () => {
  it("lets the user choose when the scan found an account to add", () => {
    expect(settleScan([found("fresh")], () => false, undefined)).toEqual({ type: "choose" });
  });

  it("succeeds with nothing to add when the scan found none", () => {
    expect(settleScan([], () => false, undefined)).toEqual({
      type: "succeed",
      outcome: "nothing_to_add",
      notice: "nothing-to-add",
    });
  });

  it("succeeds with the empty account when the wallet already holds an unused one", () => {
    expect(settleScan([found("held")], () => true, undefined)).toEqual({
      type: "succeed",
      outcome: "already_empty_account",
      notice: "already-empty",
    });
  });

  it("succeeds when the asset is restricted in the region", () => {
    const error = Object.assign(new Error("blocked"), { name: "CurrencyRegionRestrictedError" });

    expect(isRegionRestricted(error)).toBe(true);
    expect(settleScan([], () => false, error)).toEqual({
      type: "succeed",
      outcome: "region_restricted",
      notice: "region-restricted",
    });
  });

  it("fails the scan on any other error", () => {
    const error = new Error("boom");

    expect(settleScan([found("fresh")], () => false, error)).toEqual({
      type: "fail",
      error,
      notice: "scan-failed",
    });
  });

  it.each([
    ["LedgerAPI5xx", "scan-server-error"],
    ["NetworkDown", "scan-network-error"],
    ["UnknownDiscoveryCurrencyError", "scan-unsupported-currency"],
  ])("explains a %s failure with the %s notice", (name, notice) => {
    const error = Object.assign(new Error(name), { name });

    expect(settleScan([], () => false, error)).toEqual({ type: "fail", error, notice });
  });

  it("ends an unsupported derivation as an expected dead end, not a failure", () => {
    const error = Object.assign(new Error("nope"), { name: "UnsupportedDerivation" });

    expect(settleScan([], () => false, error)).toEqual({
      type: "succeed",
      outcome: "unsupported",
      notice: "scan-unsupported-derivation",
    });
  });
});

describe("the accounts the user can go on with", () => {
  const ready = discovered("ready");
  const pending = discovered("pending");
  const done = discovered("done");
  const needsDevice = new Set([pending.descriptor.key, done.descriptor.key]);
  const needsCompletion = (descriptor: AccountDescriptor) => needsDevice.has(descriptor.key);

  it("adds an account that needs nothing from the device", () => {
    expect(continuationPlan([ready], () => false, new Map())).toEqual({
      toComplete: [],
      toAdd: [{ descriptor: ready.descriptor }],
    });
  });

  it("asks the device for an account that is not complete yet", () => {
    expect(continuationPlan([pending], needsCompletion, new Map())).toEqual({
      toComplete: [pending.descriptor],
      toAdd: [],
    });
  });

  it("adds an account with the context the device gave, and a retry skips it", () => {
    const states = completionStates(
      [done.descriptor],
      [{ source: done.descriptor, state: { type: "completed", context: secret } }],
    );

    expect(continuationPlan([done], needsCompletion, states)).toEqual({
      toComplete: [],
      toAdd: [{ descriptor: done.descriptor, context: secret }],
    });
    expect(unsettled([done.descriptor], states)).toEqual([]);
  });

  it("asks a refused account again on a new press and keeps one already completed", () => {
    const states = new Map([
      ...completionStates(
        [done.descriptor],
        [{ source: done.descriptor, state: { type: "completed", context: secret } }],
      ),
      ...completionStates(
        [pending.descriptor],
        [{ source: pending.descriptor, state: { type: "refused" } }],
      ),
    ]);

    const next = askAgain(states, [pending.descriptor]);

    expect(next.get(accountDescriptorKey(done.descriptor))?.type).toBe("completed");
    expect(next.has(accountDescriptorKey(pending.descriptor))).toBe(false);
    expect(unsettled([pending.descriptor, done.descriptor], next)).toEqual([pending.descriptor]);
  });

  it("sees a refusal only when a new account is refused", () => {
    const none = completionStates([pending.descriptor], []);
    const refused = completionStates(
      [pending.descriptor],
      [{ source: pending.descriptor, state: { type: "refused" } }],
    );

    expect(hasNewRefusal(none, refused)).toBe(true);
    expect(hasNewRefusal(refused, refused)).toBe(false);
    expect(hasNewRefusal(refused, none)).toBe(false);
  });

  it("keeps a completed account on screen while another still needs the device", () => {
    const states = completionStates(
      [done.descriptor],
      [{ source: done.descriptor, state: { type: "completed", context: secret } }],
    );
    const plan = continuationPlan([done, pending], needsCompletion, states);

    expect(plan.toAdd).toEqual([{ descriptor: done.descriptor, context: secret }]);
    expect(accountsToPersist(plan)).toEqual([]);
  });

  it("names the account the device could not complete", () => {
    const error = new Error("wrong seed");
    const states = completionStates(
      [pending.descriptor],
      [{ source: pending.descriptor, state: { type: "failed", error } }],
    );

    expect(completionFailure([pending.descriptor, done.descriptor], states)).toBe(error);
    expect(completionFailure([done.descriptor], states)).toBeUndefined();
    expect(accountsToPersist(continuationPlan([pending], needsCompletion, states))).toEqual([]);
  });
});

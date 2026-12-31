import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, DistributionItem } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { useShowGeoRestrictionBanner } from "../useShowGeoRestrictionBanner";

const adiAccount = (id: string, readiness?: Account["readiness"]): Account => ({
  ...genAccount(id, { currency: getCryptoCurrencyById("adi") }),
  readiness,
});

const restricted = { ready: false, reason: "geoRestricted" };

const run = (accounts: Account[], itemAccounts: DistributionItem["accounts"] | undefined) =>
  renderHook(
    () =>
      useShowGeoRestrictionBanner(
        itemAccounts ? ({ accounts: itemAccounts } as DistributionItem) : undefined,
      ),
    {
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: accounts },
      }),
    },
  ).result.current;

describe("useShowGeoRestrictionBanner", () => {
  it("is true for a restricted account", () => {
    const account = adiAccount("restricted", restricted);

    expect(run([account], [account])).toBe(true);
  });

  it("is true for a token account whose parent is restricted", () => {
    const parent = adiAccount("parent", restricted);
    const tokenAccount = genTokenAccount(0, parent, {
      type: "TokenCurrency",
      id: "ethereum/erc20/usd__coin",
    } as never);

    expect(run([parent], [tokenAccount])).toBe(true);
  });

  it("is true when one account of a multi-network asset is restricted", () => {
    const ready = adiAccount("ready", { ready: true });
    const account = adiAccount("restricted", restricted);

    expect(run([ready, account], [ready, account])).toBe(true);
  });

  it.each([
    ["undefined readiness", undefined],
    ["ready", { ready: true }],
    ["another reason", { ready: false, reason: "activationRequired" }],
  ])("is false for an account with %s", (_label, readiness) => {
    const account = adiAccount("account", readiness);

    expect(run([account], [account])).toBe(false);
  });

  it("is false when the parent of a token account is not in the store", () => {
    const parent = adiAccount("parent", restricted);
    const tokenAccount = genTokenAccount(0, parent, { id: "x" } as never);

    expect(run([], [tokenAccount])).toBe(false);
  });

  it("is false without a distribution item", () => {
    expect(run([adiAccount("a", restricted)], undefined)).toBe(false);
  });
});

import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { accountEntriesState, accountTarget } from "tests/accountModelState";
import { resolveRouteAccountTarget } from "../useRouteAccountTarget";

const ethAccount = genAccount("resolve-route-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  subAccountsCount: 0,
});
const tokenAccount = genTokenAccount(0, ethAccount, usdcToken);
const unknownAccount = genAccount("resolve-route-unknown", {
  currency: getCryptoCurrencyById("ethereum"),
  subAccountsCount: 0,
});

const { accountEntries } = accountEntriesState([ethAccount]);
const { accountUUID } = accountTarget(ethAccount);

describe("resolveRouteAccountTarget", () => {
  it("resolves the account of an account route", () => {
    expect(resolveRouteAccountTarget(accountEntries, ethAccount.id, undefined)).toEqual({
      kind: "account",
      accountUUID,
    });
  });

  it("resolves the parent account of a token route that names it", () => {
    expect(resolveRouteAccountTarget(accountEntries, tokenAccount.id, ethAccount.id)).toEqual({
      kind: "token",
      accountUUID,
    });
  });

  it("resolves the parent account of a token account id alone", () => {
    const tokenAccountId = `${ethAccount.id}+${encodeURIComponent(usdcToken.id)}`;

    expect(resolveRouteAccountTarget(accountEntries, tokenAccountId, undefined)).toEqual({
      kind: "token",
      accountUUID,
    });
  });

  it("is unknown for an account the model does not hold", () => {
    expect(resolveRouteAccountTarget(accountEntries, unknownAccount.id, undefined)).toEqual({
      kind: "unknown",
    });
  });

  it("is unknown for a token route whose parent the model does not hold", () => {
    expect(resolveRouteAccountTarget(accountEntries, tokenAccount.id, unknownAccount.id)).toEqual({
      kind: "unknown",
    });
  });

  it.each([undefined, "", "not-an-account-id"])("is unknown for the route id %p", accountId => {
    expect(resolveRouteAccountTarget(accountEntries, accountId, undefined)).toEqual({
      kind: "unknown",
    });
  });
});

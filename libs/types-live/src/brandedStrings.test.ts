import type {
  AccountId,
  AnyAccountId,
  NonAccountString,
  OperationId,
  TokenAccountId,
  TokenCurrencyId,
  Xpub,
} from "./brandedStrings";
import type { Account, TokenAccount } from "./account";
import type { CryptoAssetsStore } from "./crypto-assets";
import type { SwapOperation } from "./swap";

const plain: string = "id";
const accountId: AccountId = plain;
const tokenAccountId: TokenAccountId = plain;
const operationId: OperationId = plain;
const tokenId: TokenCurrencyId = plain;
const xpub: Xpub = plain;

const accept = <T>(..._values: T[]) => undefined;

describe("branded strings, checked by the typecheck", () => {
  it("accept a plain string and give one back", () => {
    accept<AnyAccountId>(plain, accountId, tokenAccountId);
    accept<string>(accountId, operationId, tokenId, xpub);
    accept<NonAccountString>(plain, tokenId, "literal");
    expect(accountId).toBe(plain);
  });

  it("reject a string of another brand", () => {
    // @ts-expect-error an account id is not a token id
    accept<TokenCurrencyId>(accountId);
    // @ts-expect-error a token account id is not a token id
    accept<TokenCurrencyId>(tokenAccountId);
    // @ts-expect-error a token account is not a main account
    accept<AccountId>(tokenAccountId);
    // @ts-expect-error an extended public key is not an account id
    accept<AccountId>(xpub);
    expect.assertions(0);
  });

  it("keep the strings of an account away from what leaves the app", () => {
    // @ts-expect-error an account id
    accept<NonAccountString>(accountId);
    // @ts-expect-error a token account id
    accept<NonAccountString>(tokenAccountId);
    // @ts-expect-error an operation id, built from an account id
    accept<NonAccountString>(operationId);
    // @ts-expect-error an extended public key
    accept<NonAccountString>(xpub);
    expect.assertions(0);
  });

  it("keep the brand of the fields of the core types", () => {
    const check = (account: Account, token: TokenAccount, store: CryptoAssetsStore) => {
      // @ts-expect-error an account id is not a token id
      accept<SwapOperation["tokenId"]>(account.id);
      // @ts-expect-error an account id is not a currency id
      store.findTokenById(token.id);
      store.findTokenById(token.token.id);
    };
    expect(check).toBeInstanceOf(Function);
  });
});

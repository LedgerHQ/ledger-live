import type { TokenAccount } from "@ledgerhq/types-live";
import { genAccount } from "../../mock/account";
import { getHashFromOperationId } from "./getHashFromOperationId";

describe("getHashFromOperationId", () => {
  it.each([
    ["a UTXO account", "js:2:bitcoin:xpub-placeholder:native_segwit-0xhash-OUT"],
    [
      "a token account with a hyphen",
      "js:2:ethereum:0xa:+ethereum%2Ferc20%2Fwrapped-btc-0xhash-OUT",
    ],
    ["a sub-operation", "js:2:ethereum:0xa:-0xhash-OUT-i0"],
    ["an operation type with an underscore", "js:2:ethereum:0xa:-0xhash-NFT_OUT"],
  ])("returns only the hash from the operation id of %s", (_, operationId) => {
    expect(getHashFromOperationId(operationId)).toBe("0xhash");
  });

  describe("with the account holding the swap", () => {
    const HEDERA_ID = "js:2:hedera:0.0.1:hederaBip44";
    const account = { ...genAccount("hedera", { operationsSize: 0 }), id: HEDERA_ID };
    const tokenAccount = {
      type: "TokenAccount",
      id: `${HEDERA_ID}+hedera%2Fhts%2Fwrapped-btc_0.0.2`,
      parentId: HEDERA_ID,
    } as TokenAccount;

    it.each([
      ["a main account", account, account.id],
      ["a token account", tokenAccount, tokenAccount.id],
      ["the parent of a token account", tokenAccount, tokenAccount.parentId],
    ])("returns the full hash with hyphens from the operation id of %s", (_, holder, accountId) => {
      expect(getHashFromOperationId(`${accountId}-ab_cd-EF-OUT`, holder)).toBe("ab_cd-EF");
      expect(getHashFromOperationId(`${accountId}-ab_cd-EF-OUT-i0`, holder)).toBe("ab_cd-EF");
    });

    it.each([account, tokenAccount])("returns undefined without a hash ($id)", holder => {
      expect(getHashFromOperationId(`${holder.id}--OUT`, holder)).toBeUndefined();
      expect(getHashFromOperationId(`${holder.id}--OUT-i0`, holder)).toBeUndefined();
      expect(getHashFromOperationId(`${holder.id}-OUT`, holder)).toBeUndefined();
    });

    it("still returns only the hash when the operation id is from another account", () => {
      const operationId = "js:2:bitcoin:xpub-placeholder:native_segwit-0xhash-OUT";
      expect(getHashFromOperationId(operationId, account)).toBe("0xhash");
    });
  });

  it.each([
    ["is empty", ""],
    ["has an empty hash", "js:2:hedera:0.0.1:hederaBip44--OUT"],
    ["is not an operation id", "js:2:bitcoin:xpub:native_segwit"],
    ["has no hash after an account id with a hyphen", "js:2:ton:EQ-address:ton-OUT"],
  ])("returns undefined when the id %s", (_, operationId) => {
    expect(getHashFromOperationId(operationId)).toBeUndefined();
  });
});

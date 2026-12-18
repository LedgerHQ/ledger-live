import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { Account } from "@ledgerhq/types-live";
import { fromLegacyAccount } from "../../../../account/accountDescriptor";
import { publicKeyAccountIdBasis, syncedAccountUUID } from "./getAccountShape";

const STACKS_PUBLIC_KEY = "022a460decc9dba8c452927fecb33d7ae25a8d79dc5442b84feaf8f3aa0e2b575d";
const STACKS_ADDRESS = "SP3KS7VMY2ZNE6SB88PHR4SKRK2EEPHS8N8MCCBR9";
const ETH_ADDRESS = "0x1111111111111111111111111111111111111111";

function scanOf(currencyId: string, address: string, idBasis: string) {
  return {
    id: encodeAccountId({
      type: "js",
      version: "2",
      currencyId,
      xpubOrAddress: idBasis,
      derivationMode: "",
    }),
    derivationMode: "" as const,
    index: 0,
    currency: getCryptoCurrencyById(currencyId),
    freshAddress: address,
  };
}

describe("syncedAccountUUID", () => {
  it("keys a scanned public-key account as the account it becomes", () => {
    const { xpubOrAddress } = publicKeyAccountIdBasis(undefined, STACKS_PUBLIC_KEY, STACKS_ADDRESS);
    const scanned = scanOf("stacks", STACKS_ADDRESS, xpubOrAddress);
    const added = { ...scanned, xpub: STACKS_PUBLIC_KEY } as unknown as Account;

    expect(syncedAccountUUID(undefined, scanned)).toBe(
      computeAccountUUID(fromLegacyAccount(added)),
    );
  });

  it("keys a scanned address account as the account it becomes", () => {
    const scanned = scanOf("ethereum", ETH_ADDRESS, ETH_ADDRESS);
    const added = { ...scanned, xpub: ETH_ADDRESS } as unknown as Account;

    expect(syncedAccountUUID(undefined, scanned)).toBe(
      computeAccountUUID(fromLegacyAccount(added)),
    );
  });

  it("keeps the stored account's AccountUUID over what the scan reads", () => {
    const stored = {
      ...scanOf("ethereum", ETH_ADDRESS, ETH_ADDRESS),
      xpub: ETH_ADDRESS,
    } as unknown as Account;
    const other = "0x2222222222222222222222222222222222222222";

    expect(syncedAccountUUID(stored, scanOf("ethereum", other, other))).toBe(
      computeAccountUUID(fromLegacyAccount(stored)),
    );
  });
});

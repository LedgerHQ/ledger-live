import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";
import {
  getAssetTagI18nKey,
  isTransferDisabled,
  privateOperationMetadata,
  type OperationWithMetadata,
} from "../familyAccountSlots";

jest.mock("~/generated/isTransferDisabled", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

jest.mock("~/generated/getAssetTagI18nKey", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

const xrpAccount = genAccount("family-account-slots-xrp", {
  currency: getCryptoCurrencyById("ripple"),
});
const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });
const tokenAccount = genTokenAccount(0, xrpAccount, usdcToken);

describe("isTransferDisabled", () => {
  const xrpSlot = jest.mocked(perFamilyIsTransferDisabled.xrp);

  beforeEach(() => {
    xrpSlot.mockReturnValue(true);
  });

  it("asks the family of the parent account about a token account", () => {
    expect(isTransferDisabled(tokenAccount, xrpAccount)).toBe(true);
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("asks the family of a main account", () => {
    expect(isTransferDisabled(xrpAccount, null)).toBe(true);
  });

  it("keeps an account of a family without the slot transferable", () => {
    expect(isTransferDisabled(bitcoinAccount, null)).toBe(false);
  });
});

describe("getAssetTagI18nKey", () => {
  const xrpSlot = jest.mocked(perFamilyGetAssetTagI18nKey.xrp);

  beforeEach(() => {
    xrpSlot.mockReturnValue("family.tag");
  });

  it("asks the family of the parent account about a token account", () => {
    expect(getAssetTagI18nKey(tokenAccount, xrpAccount)).toBe("family.tag");
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("leaves an account of a family without the slot untagged", () => {
    expect(getAssetTagI18nKey(bitcoinAccount, null)).toBeUndefined();
  });
});

describe("privateOperationMetadata", () => {
  const publicSend: OperationWithMetadata = { type: "OUT", recipients: ["t1change"], extra: {} };
  const privateSend: OperationWithMetadata = {
    type: "OUT",
    recipients: ["u1shielded"],
    extra: { memo: "rent", zcashPrivate: true },
  };

  it("keeps the public copy of an operation of a family without the slot", () => {
    const metadata = privateOperationMetadata("bitcoin");

    expect(metadata.fromStored(publicSend, privateSend)).toBe(publicSend);
    expect(metadata.fromPending(publicSend, privateSend)).toBe(publicSend);
  });

  it("keeps the public copy when the account has no family", () => {
    expect(privateOperationMetadata(undefined).fromStored(publicSend, privateSend)).toBe(
      publicSend,
    );
  });

  it("gives a zcash send rebuilt from public data its private extra and shielded recipient", () => {
    expect(privateOperationMetadata("zcash").fromStored(publicSend, privateSend)).toEqual(
      privateSend,
    );
  });

  it("keeps the recipients of a zcash send that already has its private extra", () => {
    const synced: OperationWithMetadata = { ...publicSend, extra: privateSend.extra };

    expect(privateOperationMetadata("zcash").fromStored(synced, privateSend)).toBe(synced);
  });

  it("keeps the recipients of a zcash receive, adding only its private extra", () => {
    const publicReceive: OperationWithMetadata = { type: "IN", recipients: ["t1mine"] };
    const privateReceive: OperationWithMetadata = {
      type: "IN",
      recipients: ["u1mine"],
      extra: { memo: "thanks" },
    };

    expect(privateOperationMetadata("zcash").fromStored(publicReceive, privateReceive)).toEqual({
      type: "IN",
      recipients: ["t1mine"],
      extra: { memo: "thanks" },
    });
  });

  it("gives a confirmed zcash send the recipient and private extra of its pending copy", () => {
    expect(privateOperationMetadata("zcash").fromPending(publicSend, privateSend)).toEqual(
      privateSend,
    );
  });

  it("keeps the recipients of a confirmed zcash send whose pending copy has none", () => {
    const pending: OperationWithMetadata = { type: "OUT", extra: { memo: "rent" } };

    expect(privateOperationMetadata("zcash").fromPending(publicSend, pending)).toEqual({
      ...publicSend,
      extra: { memo: "rent" },
    });
  });

  it("leaves a confirmed zcash receive as it is", () => {
    const receive: OperationWithMetadata = { type: "IN", recipients: ["t1mine"] };

    expect(privateOperationMetadata("zcash").fromPending(receive, privateSend)).toBe(receive);
  });
});

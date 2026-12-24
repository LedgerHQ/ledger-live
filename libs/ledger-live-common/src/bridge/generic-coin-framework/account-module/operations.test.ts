import type { AccountOperation } from "@ledgerhq/account-module-framework";
import { isInBlock, toCoreOperation, toLiveOperation } from "./operations";

const ADDRESS = "address";
const date = new Date("2026-12-15T00:00:00Z");
const block = { height: 212, hash: "block", time: date };

const operation = (fields: Partial<AccountOperation> = {}): AccountOperation => ({
  id: "tx-OUT",
  hash: "tx",
  type: "OUT",
  senders: [ADDRESS],
  recipients: ["other"],
  value: 12n,
  fee: 2n,
  feesPayer: ADDRESS,
  asset: { type: "native" },
  date,
  failed: false,
  block,
  ...fields,
});

describe("isInBlock", () => {
  it.each([
    ["in a block", {}, true],
    ["in the mempool", { block: null }, false],
    ["broadcast and not seen", { block: null, optimistic: true }, false],
    ["optimistic with a block", { optimistic: true }, false],
  ])("tells an operation %s", (_, fields, expected) => {
    expect(isInBlock(operation(fields))).toBe(expected);
  });
});

describe("toCoreOperation", () => {
  it("takes the fee out of the value", () => {
    expect(toCoreOperation(operation())).toMatchObject({
      value: 10n,
      tx: { fees: 2n, feesPayer: ADDRESS, block },
    });
  });

  it("keeps the memo and the asset of the fee", () => {
    const feesAsset = { type: "erc20", assetReference: "0xfee" };
    const memo = { type: "text", value: "hello" };
    expect(toCoreOperation(operation({ memo, feesAsset }))).toMatchObject({
      memo,
      tx: { feesAsset },
    });
  });
});

describe("toLiveOperation", () => {
  it("gives the row the amounts of the module and a reference to its operation", () => {
    const row = toLiveOperation("accountId", operation(), ADDRESS);
    expect(row.value.toFixed()).toBe("12");
    expect(row.fee.toFixed()).toBe("2");
    expect(row.blockHeight).toBe(212);
    expect(row.extra).toMatchObject({ accountModule: { c: "#-OUT", p: 1 } });
  });
});

import BigNumber from "bignumber.js";
import { mockAccountOperation } from "@domain/entity-account-operation/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import {
  buildTransactionItems,
  counterpartyAddressOf,
  signedOperationAmount,
} from "./transactionItems";

const ethereum = getCryptoCurrencyById("ethereum");
const usdt = mockTokenCurrency();
const currencies = new Map<string, CryptoCurrency | TokenCurrency>([
  [ethereum.id, ethereum],
  [usdt.id, usdt],
]);
const options = { currencies, lastSeenTs: null, poisoningFamilies: null };

describe("signedOperationAmount", () => {
  it("is the value for an incoming operation", () => {
    expect(signedOperationAmount({ type: "IN", value: "10", fee: "1" })).toEqual(new BigNumber(10));
  });

  it("is the negated value for an outgoing operation", () => {
    expect(signedOperationAmount({ type: "OUT", value: "10", fee: "1" })).toEqual(
      new BigNumber(-10),
    );
  });

  it("is the negated fee for a staking operation, which moves no value out of the account", () => {
    expect(signedOperationAmount({ type: "VOTE", value: "10", fee: "1" })).toEqual(
      new BigNumber(-1),
    );
  });

  it("is zero for an operation type that moves nothing", () => {
    expect(signedOperationAmount({ type: "NONE", value: "10", fee: "1" })).toEqual(
      new BigNumber(0),
    );
  });
});

describe("counterpartyAddressOf", () => {
  const parties = { senders: ["0xsender"], recipients: ["0xrecipient"] };

  it("is the sender of an incoming operation and the recipient of an outgoing one", () => {
    expect(counterpartyAddressOf({ type: "IN", ...parties })).toBe("0xsender");
    expect(counterpartyAddressOf({ type: "OUT", ...parties })).toBe("0xrecipient");
  });

  it("is empty when the operation lists no counterparty", () => {
    expect(counterpartyAddressOf({ type: "OUT", senders: [], recipients: [] })).toBe("");
  });
});

describe("buildTransactionItems", () => {
  it("keeps the order of the source and maps each row", () => {
    const first = mockAccountOperation({
      id: "a",
      type: "IN",
      assetId: "ethereum",
      confirmed: true,
    });
    const second = mockAccountOperation({
      id: "b",
      type: "OUT",
      assetId: "ethereum",
      confirmed: false,
    });
    const items = buildTransactionItems([first, second], options);
    expect(items.map(item => item.id)).toEqual(["a", "b"]);
    expect(items.map(item => item.isPending)).toEqual([false, true]);
    expect(items[0]?.family).toBe("evm");
  });

  it("marks an operation newer than the last seen one as unread", () => {
    const operation = mockAccountOperation({ id: "a", date: "2026-01-02T00:00:00.000Z" });
    const [item] = buildTransactionItems([operation], {
      ...options,
      lastSeenTs: new Date("2026-01-01T00:00:00.000Z").getTime(),
    });
    expect(item?.isUnread).toBe(true);
  });

  it("leaves out an operation whose currency is not resolved yet", () => {
    const token = mockAccountOperation({ id: "a", assetId: usdt.id });
    expect(buildTransactionItems([token], { ...options, currencies: new Map() })).toEqual([]);
  });

  describe("zero-value token transfers", () => {
    const zeroTransfer = mockAccountOperation({ id: "z", assetId: usdt.id, value: "0" });
    const realTransfer = mockAccountOperation({ id: "r", assetId: usdt.id, value: "5" });
    const zeroCoinTransfer = mockAccountOperation({ id: "c", assetId: "ethereum", value: "0" });

    it("are kept when the filter is off", () => {
      expect(buildTransactionItems([zeroTransfer], options)).toHaveLength(1);
    });

    it("are left out when the filter covers the family of the token's network", () => {
      const filtered = { ...options, poisoningFamilies: ["evm"] };
      expect(
        buildTransactionItems([zeroTransfer, realTransfer, zeroCoinTransfer], filtered).map(
          ({ id }) => id,
        ),
      ).toEqual(["r", "c"]);
    });

    it("are kept when the filter covers another family", () => {
      expect(
        buildTransactionItems([zeroTransfer], { ...options, poisoningFamilies: ["tron"] }),
      ).toHaveLength(1);
    });
  });
});

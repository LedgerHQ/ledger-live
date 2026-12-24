import BigNumber from "bignumber.js";
import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";
import { TRX_FEE_ASSET } from "./fixtures/approvedOffer";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import { getSponsoredShortfall, type SponsoredShortfall } from "./offerAffordability";

const pendingOut = (value: number, fee = 0) =>
  ({ type: "OUT", value: new BigNumber(value), fee: new BigNumber(fee) }) as Operation;

const usdtWith = (spendable: number, pendingOperations: Operation[] = []) =>
  ({
    type: "TokenAccount",
    id: "usdt",
    spendableBalance: new BigNumber(spendable),
    pendingOperations,
  }) as TokenAccount;

const tronWith = (spendable: number, pendingOperations: Operation[] = []) =>
  ({
    type: "Account",
    id: "tron",
    spendableBalance: new BigNumber(spendable),
    pendingOperations,
  }) as Account;

const NO_BURN = { rentPayment: 0n, transfer: 0n };
const BURN = { rentPayment: 268_000n, transfer: 132_000n };

type Params = Parameters<typeof getSponsoredShortfall>[0];

describe("getSponsoredShortfall", () => {
  describe("a rent paid in TRX", () => {
    const check = (trx: Account, overrides: Partial<Params> = {}) =>
      getSponsoredShortfall({
        mainAccount: trx,
        account: usdtWith(50_000_000),
        amount: new BigNumber(1_000_000),
        feeAsset: TRX_FEE_ASSET,
        feeTokenAccount: null,
        quote: { value: 2_000_000n, networkFees: BURN },
        ...overrides,
      });

    it.each<[string, number, SponsoredShortfall | null]>([
      ["covers the rent and both network fees exactly", 2_400_000, null],
      ["is one sun short", 2_399_999, "native"],
    ])("when the TRX balance %s", (_, trx, expected) => {
      expect(check(tronWith(trx))).toBe(expected);
    });

    it("counts the value and the fee of unsynced TRX sends", () => {
      expect(check(tronWith(5_000_000, [pendingOut(2_500_000, 100_000)]))).toBeNull();
      expect(check(tronWith(5_000_000, [pendingOut(2_500_000, 100_001)]))).toBe("native");
    });

    it("leaves a USDT amount above the balance to the amount's own error", () => {
      const overrides = { account: usdtWith(0), amount: new BigNumber(1_000_000) };

      expect(check(tronWith(2_400_000), overrides)).toBeNull();
    });
  });

  describe("a rent paid in USDT", () => {
    const check = (usdt: TokenAccount | null, overrides: Partial<Params> = {}) =>
      getSponsoredShortfall({
        mainAccount: tronWith(0),
        account: usdt ?? tronWith(0),
        amount: new BigNumber(6_800_000),
        feeAsset: USDT_FEE_ASSET,
        feeTokenAccount: usdt,
        quote: { value: 3_200_000n, networkFees: NO_BURN },
        ...overrides,
      });

    it.each<[string, number, SponsoredShortfall | null]>([
      ["covers the amount and the rent exactly", 10_000_000, null],
      ["is one unit short", 9_999_999, "feeToken"],
    ])("when the USDT balance %s", (_, usdt, expected) => {
      expect(check(usdtWith(usdt))).toBe(expected);
    });

    it("counts unsynced USDT sends", () => {
      expect(check(usdtWith(10_000_000, [pendingOut(1)]))).toBe("feeToken");
    });

    it.each<[number, SponsoredShortfall | null]>([
      [3_200_000, null],
      [3_199_999, "feeToken"],
    ])(
      "counts only the rent when the send spends another asset (%d USDT)",
      (spendable, expected) => {
        expect(check(usdtWith(spendable), { account: tronWith(0) })).toBe(expected);
      },
    );

    it.each<[number, SponsoredShortfall | null]>([
      [400_000, null],
      [399_999, "native"],
    ])("needs TRX only for the fees its transactions still burn (%d sun)", (trx, expected) => {
      const overrides = {
        mainAccount: tronWith(trx),
        quote: { value: 3_200_000n, networkFees: BURN },
      };

      expect(check(usdtWith(10_000_000), overrides)).toBe(expected);
    });

    it("is short of the token without an account for it, even before a quote", () => {
      expect(check(null)).toBe("feeToken");
      expect(check(null, { quote: null })).toBe("feeToken");
    });
  });

  it("gives no verdict before a quote", () => {
    expect(
      getSponsoredShortfall({
        mainAccount: tronWith(0),
        account: usdtWith(0),
        amount: new BigNumber(1),
        feeAsset: TRX_FEE_ASSET,
        feeTokenAccount: null,
        quote: null,
      }),
    ).toBeNull();
  });
});

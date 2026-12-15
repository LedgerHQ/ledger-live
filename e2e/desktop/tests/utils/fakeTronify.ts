import { expect } from "@playwright/test";
import {
  ELIGIBILITY_PATH,
  RENT_ORDER_PATH,
  RENT_PAYMENT_UPLOAD_PATH,
  RENT_QUOTE_PATH,
  hasUsdtTransferBroadcast,
  type FakeTronify,
} from "@ledgerhq/live-e2e-shared/tronify/index";
import { step } from "tests/misc/reporters/step";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

const FAKE_TIMEOUT_MS = TIMEOUT.xlarge;

type ExpectUsdtTransferBroadcastOptions = {
  recipient: string | undefined;
  amount: string;
};

/** Checks on the local fake standing in for Tronify and TronGrid: what the app sent it. */
export class FakeTronifyChecks {
  constructor(private readonly fake: FakeTronify) {}

  private requestCount(path: string) {
    return this.fake.log().filter(request => request.path.startsWith(path)).length;
  }

  private reachedTronGrid() {
    return this.fake.log().some(({ path }) => path.startsWith("/trongrid/"));
  }

  /**
   * SAFETY: call before signing a TX-A. The specs use real Tronify payees, so only the coin-config
   * override keeps the app off the real Tronify and, once TX-C is broadcast, off the real TronGrid.
   * Returns the payee the device must show: the one the app's single order got.
   */
  @step("Expect the app to order one rent from the fake Tronify")
  async expectRentOrdered(): Promise<string> {
    await expect
      .poll(
        () => ({ orders: this.requestCount(RENT_ORDER_PATH), tronGrid: this.reachedTronGrid() }),
        { timeout: FAKE_TIMEOUT_MS },
      )
      .toEqual({ orders: 1, tronGrid: true });
    const order = this.fake.orders().at(-1);
    if (!order) throw new Error("The fake Tronify logged a rent order but kept none");
    return order.payee;
  }

  @step("Expect the app to have placed and paid one rent order")
  async expectRentPaidOnce() {
    await expect
      .poll(
        () => ({
          orders: this.requestCount(RENT_ORDER_PATH),
          uploads: this.requestCount(RENT_PAYMENT_UPLOAD_PATH),
        }),
        { timeout: FAKE_TIMEOUT_MS },
      )
      .toEqual({ orders: 1, uploads: 1 });
  }

  /**
   * SAFETY: call before signing a transfer the app broadcasts. Only the coin-config override keeps
   * the broadcast off the real TronGrid.
   */
  @step("Expect the app to call the fake TronGrid")
  async expectTronGridReached() {
    await expect.poll(() => this.reachedTronGrid(), { timeout: FAKE_TIMEOUT_MS }).toBe(true);
  }

  @step("Expect the app to have asked Tronify whether it serves the user")
  async expectEligibilityChecked() {
    await expect
      .poll(() => this.requestCount(ELIGIBILITY_PATH), { timeout: FAKE_TIMEOUT_MS })
      .toBeGreaterThan(0);
  }

  @step("Expect one eligibility check, and no rent quote or order")
  expectOneEligibilityCheckAndNoRent(): Promise<void> {
    expect({
      eligibilityChecks: this.requestCount(ELIGIBILITY_PATH),
      quotes: this.requestCount(RENT_QUOTE_PATH),
      orders: this.requestCount(RENT_ORDER_PATH),
    }).toEqual({ eligibilityChecks: 1, quotes: 0, orders: 0 });
    return Promise.resolve();
  }

  @step("Count the rent quotes the app asked for")
  rentQuoteCount(): Promise<number> {
    return Promise.resolve(this.requestCount(RENT_QUOTE_PATH));
  }

  @step("Expect the app to have asked for no rent quote beyond the first $0")
  expectNoNewRentQuote(quotesBefore: number): Promise<void> {
    expect(this.requestCount(RENT_QUOTE_PATH)).toBe(quotesBefore);
    return Promise.resolve();
  }

  @step("Expect a $0.amount USDT transfer to $0.recipient broadcast to the fake TronGrid")
  async expectUsdtTransferBroadcast(options: ExpectUsdtTransferBroadcastOptions) {
    const { recipient, amount } = options;
    await expect
      .poll(() => hasUsdtTransferBroadcast({ fake: this.fake, recipient, amount }), {
        timeout: FAKE_TIMEOUT_MS,
      })
      .toBe(true);
  }

  /** Delivers the energy of every paid rent, as a rent landing late. */
  @step("Land the energy of every paid rent")
  landPaidRents(): Promise<void> {
    this.fake.landPaidRents();
    return Promise.resolve();
  }
}

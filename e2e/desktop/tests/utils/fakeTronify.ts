import { expect } from "@playwright/test";
import {
  RENT_ORDER_PATH,
  RENT_ORDER_READ_PATH,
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

  @step("Expect the app to have checked the paid rent's delivery")
  async expectRentDeliveryChecked() {
    // A second read starts only once the first one, which saw the payment, has finished.
    await expect
      .poll(() => this.requestCount(RENT_ORDER_READ_PATH), { timeout: FAKE_TIMEOUT_MS })
      .toBeGreaterThan(1);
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

  @step("End the energy delivery wait of every paid rent")
  endDeliveryWait(): Promise<void> {
    this.fake.endDeliveryWait();
    return Promise.resolve();
  }

  @step("Expect the app to have broadcast nothing")
  expectNothingBroadcast(): Promise<void> {
    expect(this.fake.broadcasts()).toHaveLength(0);
    return Promise.resolve();
  }

  /** Delivers the energy of every paid rent, as a rent landing late. */
  @step("Land the energy of every paid rent")
  landPaidRents(): Promise<void> {
    this.fake.landPaidRents();
    return Promise.resolve();
  }
}

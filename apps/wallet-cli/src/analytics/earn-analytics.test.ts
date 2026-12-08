import { afterAll, beforeEach, describe, expect, it, spyOn } from "bun:test";
import * as analytics from "@shared/analytics";
import { trackEarnDepositStarted, trackEarnWithdrawStarted } from "./earn-analytics";

const WALLET_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const SOLANA_ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

const trackCalls: { event: string; properties?: unknown }[] = [];
const trackSpy = spyOn(analytics, "track").mockImplementation((event, properties) => {
  trackCalls.push({ event, properties });
  return Promise.resolve();
});

afterAll(() => {
  trackSpy.mockRestore();
});

beforeEach(() => {
  trackCalls.length = 0;
});

function startedAmount(amount: string | undefined): unknown {
  trackEarnDepositStarted({
    family: "evm",
    network: "ethereum",
    amount: amount ?? "",
    dryRun: true,
  });
  trackEarnWithdrawStarted({
    family: "evm",
    network: "ethereum",
    hasStakeAccount: false,
    amount,
    finalize: false,
    dryRun: true,
  });
  const [deposit, withdraw] = trackCalls.map(call => call.properties as Record<string, unknown>);
  expect(withdraw.amount).toEqual(deposit.amount);
  return deposit.amount;
}

describe("earn started events", () => {
  it.each(["100 USDC", "USDC 100", "1.5 SOL", "0.25", "100USDC", "50 USDC.e"])(
    "keep a valid amount as typed: %s",
    amount => {
      expect(startedAmount(amount)).toBe(amount);
    },
  );

  it.each([WALLET_ADDRESS, `0 ${WALLET_ADDRESS.slice(2)}`, SOLANA_ADDRESS, "1e18", "-5 USDC"])(
    "omit an amount that is not a number with a ticker: %s",
    amount => {
      expect(startedAmount(amount)).toBeUndefined();
    },
  );

  it("omits a 100 000-character amount built to make a regex backtrack", () => {
    expect(startedAmount(`${"1".repeat(50_000)}${" ".repeat(50_000)}!`)).toBeUndefined();
  });
});

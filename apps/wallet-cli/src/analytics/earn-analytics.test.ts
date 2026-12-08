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
  it.each(["100 USDC", "USDC 100", "1.5 SOL", "0.25", "50 USDC.e", "1000000000000 SHIB"])(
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

  it.each([
    ["Bitcoin P2PKH", "1BoatSLRHtKNngkdXEeobR76b53LETtpyT"],
    ["Bitcoin P2PKH made of a digit run and a short tail", "1111111111111111111114oLvT2"],
    ["Bitcoin P2SH", "3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy"],
    ["Bitcoin bech32", "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"],
    ["Bitcoin bech32 in capitals", "BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ"],
    ["Bitcoin bech32m", "bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297"],
    ["Solana", SOLANA_ADDRESS],
    ["Solana starting with a digit", "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T"],
    ["Ethereum", WALLET_ADDRESS],
    ["Litecoin", "LdP8Qox1VAhCzLJNqrr74YovaWYyNBUWvL"],
    ["Litecoin bech32", "ltc1qg82z2s3nyxp8ry4w5h8y0mz6c0r6gzt3vzqg8r"],
    ["Dogecoin", "DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L"],
    ["base58 made only of digits", "1111111111111111111111111111111"],
    ["address split into a number and a ticker", "1 BoatSLRHtKNngkdXEeobR76b53LETtpyT"],
    ["address with a space inside", "bc1q ar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"],
    ["number glued to its ticker, the shape of a digit-run address", "100USDC"],
  ])("omit an address-shaped amount: %s", (_format, amount) => {
    expect(startedAmount(amount)).toBeUndefined();
  });

  it("omits a 100 000-character amount built to make a regex backtrack", () => {
    expect(startedAmount(`${"1".repeat(50_000)}${" ".repeat(50_000)}!`)).toBeUndefined();
  });
});

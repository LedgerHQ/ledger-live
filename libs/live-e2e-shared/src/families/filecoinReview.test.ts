import assert from "node:assert/strict";
import test from "node:test";
import {
  expectFilecoinAmountOnDevice,
  expectFilecoinRecipientOnDevice,
  formatFilecoinDeviceAmount,
} from "./filecoinReview";

const RECIPIENT = "f1abcdefghijklmnopqrstuvwxyz234567abcdefg";

const review = ({
  to = [RECIPIENT],
  value = ["FIL 0.000100000000000000"],
  gasLimit = "FIL 0.000000000001500000",
} = {}) => [
  "Review transaction",
  "To ",
  ...to,
  "From ",
  "f1zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
  "Value ",
  ...value,
  "Gas Limit ",
  gasLimit,
  "Nonce ",
  "3",
];

test("pads the amount to the 18 decimals the app prints", () => {
  assert.equal(formatFilecoinDeviceAmount("0.0001"), "FIL 0.000100000000000000");
  assert.equal(formatFilecoinDeviceAmount("2"), "FIL 2.000000000000000000");
});

test("rejects an amount with more decimals than the coin", () => {
  assert.throws(() => formatFilecoinDeviceAmount("0.0000000000000000001"), /more than 18/);
});

test("rejects a malformed amount instead of keeping its prefix", () => {
  for (const amount of ["0.0001.", "0.0001.5", "1..0", ".5", "5.", "", "1e-4", "-1"]) {
    assert.throws(() => formatFilecoinDeviceAmount(amount), /is not a decimal number/, amount);
  }
});

test("accepts the amount on one screen", () => {
  expectFilecoinAmountOnDevice("0.0001", review());
});

test("rejects an amount that only differs by a skipped zero", () => {
  const events = review({ value: ["FIL 0.000010000000000000"] });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /Value FIL/);
});

test("rejects a wrong amount even when a gas field shows the expected one", () => {
  const events = review({
    value: ["FIL 0.000200000000000000"],
    gasLimit: "FIL 0.000100000000000000",
  });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /Value FIL/);
});

test("accepts the recipient on one screen", () => {
  expectFilecoinRecipientOnDevice(RECIPIENT, review());
});

test("rejects a recipient with an extra character", () => {
  const events = review({ to: [`${RECIPIENT}a`] });
  assert.throws(() => expectFilecoinRecipientOnDevice(RECIPIENT, events), /To f1/);
});

test("rejects a recipient missing a character", () => {
  const events = review({ to: [RECIPIENT.slice(0, -1)] });
  assert.throws(() => expectFilecoinRecipientOnDevice(RECIPIENT, events), /To f1/);
});

// Recorded from Speculos on a Filecoin send of 0.0001 FIL. The addresses are replaced by
// placeholders of the same length, split where the device split the real ones.
const FROM = "f1zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz";

const nanoSPTrace = [
  "Filecoin",
  "Ready",
  "Please",
  "review",
  "To ",
  RECIPIENT.slice(0, 19),
  RECIPIENT.slice(19, 36),
  RECIPIENT.slice(36),
  "From ",
  FROM.slice(0, 20),
  FROM.slice(20, 38),
  FROM.slice(38),
  "Value ",
  "FIL",
  " ",
  "0.00010000000000000",
  "0",
  "Gas Limit ",
  "1524703",
  "Gas Fee Cap ",
  "FIL",
  " ",
  "0.0000000000051904",
  "23",
  "Max Fees ",
  "FIL",
  " ",
  "0.00000791385351936",
  "9",
  "Method ",
  "Transfer ",
  "APPROVE",
];

const staxTrace = [
  "Filecoin",
  "This application enables",
  "signing transactions on the",
  "Filecoin network",
  "Quit app",
  "Review transaction",
  "Swipe to review",
  "Reject",
  "1 of 4",
  "To ",
  RECIPIENT.slice(0, 20),
  RECIPIENT.slice(20, 38),
  RECIPIENT.slice(38),
  "From ",
  FROM.slice(0, 20),
  FROM.slice(20, 38),
  FROM.slice(38),
  "Value ",
  "FIL 0.000100000000",
  "000000",
  "Reject",
  "2 of 4",
  "Gas Limit ",
  "1524703",
  "Gas Fee Cap ",
  "FIL 0.000000000005",
  "111923",
  "Max Fees ",
  "FIL 0.0000077941643",
  "33869",
  "Method ",
  "Transfer ",
  "Reject",
  "3 of 4",
  "Sign transaction?",
  "Reject",
  "4 of 4",
  "Hold to sign",
];

for (const [device, trace] of [
  ["Nano S Plus", nanoSPTrace],
  ["Stax", staxTrace],
] as const) {
  test(`reads the recipient and amount from a recorded ${device} review`, () => {
    expectFilecoinRecipientOnDevice(RECIPIENT, [...trace]);
    expectFilecoinAmountOnDevice("0.0001", [...trace]);
  });

  test(`rejects another recipient or amount on a recorded ${device} review`, () => {
    assert.throws(() => expectFilecoinRecipientOnDevice(FROM, [...trace]), /To f1/);
    assert.throws(() => expectFilecoinAmountOnDevice("0.00001", [...trace]), /Value FIL/);
  });
}

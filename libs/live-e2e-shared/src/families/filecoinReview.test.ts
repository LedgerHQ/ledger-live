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
  assert.equal(formatFilecoinDeviceAmount("0.0001"), "FIL0.000100000000000000");
  assert.equal(formatFilecoinDeviceAmount("2"), "FIL2.000000000000000000");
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

test("accepts the amount split over Nano pages", () => {
  const events = ["Value [1/2]", "FIL 0.0001000", "Value [2/2]", "00000000000", "Gas Limit ", "1"];
  expectFilecoinAmountOnDevice("0.0001", events);
});

test("accepts the amount split over touch pages", () => {
  const events = ["Value (1/2)", "FIL 0.0001000", "Value (2/2)", "00000000000", "Gas Limit", "1"];
  expectFilecoinAmountOnDevice("0.0001", events);
});

test("rejects an amount that only differs by a skipped zero", () => {
  const events = review({ value: ["FIL 0.000010000000000000"] });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /"Value" field/);
});

test("rejects an amount with extra digits after the expected one", () => {
  const events = review({ value: ["FIL 0.0001000000000000001"] });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /"Value" field/);
});

test("rejects a wrong amount even when a gas field shows the expected one", () => {
  const events = review({
    value: ["FIL 0.000200000000000000"],
    gasLimit: "FIL 0.000100000000000000",
  });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /"Value" field/);
});

test("throws when the Value field is missing", () => {
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", ["To ", RECIPIENT]), /not found/);
});

test("accepts the recipient on one screen", () => {
  expectFilecoinRecipientOnDevice(RECIPIENT, review());
});

test("accepts the recipient split over pages", () => {
  const events = [
    "To [1/2]",
    RECIPIENT.slice(0, 20),
    "To [2/2]",
    RECIPIENT.slice(20),
    "From ",
    "f1z",
  ];
  expectFilecoinRecipientOnDevice(RECIPIENT, events);
});

test("rejects a recipient with an extra character", () => {
  const events = review({ to: [`${RECIPIENT}a`] });
  assert.throws(() => expectFilecoinRecipientOnDevice(RECIPIENT, events), /"To" field/);
});

test("rejects a recipient missing a character", () => {
  const events = review({ to: [RECIPIENT.slice(0, -1)] });
  assert.throws(() => expectFilecoinRecipientOnDevice(RECIPIENT, events), /"To" field/);
});

test("rejects a field whose last announced page is missing", () => {
  const events = ["Value [1/2]", "FIL 0.000100000000000000", "Gas Limit ", "1"];
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /shows 1 of its 2 pages/);
});

test("rejects a continuation page with invalid text", () => {
  const events = [
    "Value [1/2]",
    "FIL 0.000100000000000000",
    "Value [2/2]",
    "x!",
    "Gas Limit ",
    "1",
  ];
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /unexpected text "x!"/);
});

test("rejects pages shown out of order", () => {
  const events = [
    "To (2/2)",
    RECIPIENT.slice(20),
    "To (1/2)",
    RECIPIENT.slice(0, 20),
    "From ",
    "f1z",
  ];
  assert.throws(() => expectFilecoinRecipientOnDevice(RECIPIENT, events), /page 2\/2 where 1\/2/);
});

test("rejects a recipient whose second page is invalid even when the first page matches", () => {
  const events = ["To [1/2]", RECIPIENT, "To [2/2]", "NOT AN ADDRESS", "From ", "f1z"];
  assert.throws(
    () => expectFilecoinRecipientOnDevice(RECIPIENT, events),
    /unexpected text "NOT AN ADDRESS"/,
  );
});

test("rejects a matching amount followed by an invalid fragment on the same page", () => {
  const events = review({ value: ["FIL 0.000100000000000000", "x!"] });
  assert.throws(() => expectFilecoinAmountOnDevice("0.0001", events), /unexpected text "x!"/);
});

test("rejects a matching recipient followed by an invalid fragment on its last page", () => {
  const events = [
    "To [1/2]",
    RECIPIENT.slice(0, 20),
    "To [2/2]",
    RECIPIENT.slice(20),
    "NOT AN ADDRESS",
    "From ",
    "f1z",
  ];
  assert.throws(
    () => expectFilecoinRecipientOnDevice(RECIPIENT, events),
    /unexpected text "NOT AN ADDRESS"/,
  );
});

test("rejects a field that is not followed by the next field", () => {
  const events = ["Value ", "FIL 0.000100000000000000"];
  assert.throws(
    () => expectFilecoinAmountOnDevice("0.0001", events),
    /not followed by the "Gas Limit" field/,
  );
});

test("rejects a page that shows no text", () => {
  const events = ["Value [1/2]", "FIL 0.000100000000000000", "Value [2/2]", "Gas Limit ", "1"];
  assert.throws(
    () => expectFilecoinAmountOnDevice("0.0001", events),
    /page 2\/2 has no valid text/,
  );
});

test("ignores blank and whitespace-only Speculos events", () => {
  const events = review({ value: ["", "FIL 0.000100000000000000", "   "] });
  expectFilecoinAmountOnDevice("0.0001", events);
});

test("ignores NBGL touch chrome between fields and pages", () => {
  const events = [
    "To",
    RECIPIENT,
    "Reject",
    "1 of 3",
    "From",
    "f1zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
    "Value (1/2)",
    "FIL 0.0001000",
    "Reject",
    "2 of 3",
    "Value (2/2)",
    "00000000000",
    "Reject",
    "3 of 3",
    "Gas Limit",
    "FIL 0.000000000001500000",
  ];
  expectFilecoinRecipientOnDevice(RECIPIENT, events);
  expectFilecoinAmountOnDevice("0.0001", events);
});

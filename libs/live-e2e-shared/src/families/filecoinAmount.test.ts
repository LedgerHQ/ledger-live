import assert from "node:assert/strict";
import test from "node:test";
import { expectFilecoinAmountOnDevice, formatFilecoinDeviceAmount } from "./filecoinAmount";

const review = (value: string[]) => [
  "Review transaction",
  "To",
  "f1abc",
  "Value",
  ...value,
  "Gas Limit",
  "FIL 0.000000000001500000",
];

test("pads the amount to the 18 decimals the app prints", () => {
  assert.equal(formatFilecoinDeviceAmount("0.0001"), "FIL0.000100000000000000");
  assert.equal(formatFilecoinDeviceAmount("2"), "FIL2.000000000000000000");
});

test("rejects an amount with more decimals than the coin", () => {
  assert.throws(() => formatFilecoinDeviceAmount("0.0000000000000000001"), /more than 18/);
});

test("accepts the amount on one screen", () => {
  expectFilecoinAmountOnDevice("0.0001", review(["FIL 0.000100000000000000"]));
});

test("accepts the amount split over pages with a title between them", () => {
  expectFilecoinAmountOnDevice("0.0001", review(["FIL 0.0001000", "Value (2/2)", "00000000000"]));
});

test("rejects an amount that only differs by a skipped zero", () => {
  assert.throws(
    () => expectFilecoinAmountOnDevice("0.0001", review(["FIL 0.000010000000000000"])),
    /Expected the device to show/,
  );
});

test("rejects an amount that only starts with the expected digits", () => {
  assert.throws(
    () => expectFilecoinAmountOnDevice("0.0001", review(["FIL 0.000110000000000000"])),
    /Expected the device to show/,
  );
});

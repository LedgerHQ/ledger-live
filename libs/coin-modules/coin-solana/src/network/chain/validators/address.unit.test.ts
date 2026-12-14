import { create, is } from "superstruct";
import { AddressFromString } from "./address";

describe("AddressFromString", () => {
  it.each([
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "11111111111111111111111111111111",
    "BwhZU7ufcbevBa2GfYjgS7Lf98rB8irdqAD8iZRAK6yt",
  ])("keeps the address %s as the same string", address => {
    expect(create(address, AddressFromString)).toEqual(address);
  });

  it.each([
    ["too short", "EPjFWdd5AufqSSqeM2"],
    ["not base58", "0OIl0OIl0OIl0OIl0OIl0OIl0OIl0OIl0OIl"],
    ["empty", ""],
    ["a number", 42],
    ["a null", null],
  ])("refuses a value that is %s", (_name, value) => {
    expect(is(value, AddressFromString)).toEqual(false);
  });
});

import BigNumber from "bignumber.js";
import { coerce, instance, string } from "superstruct";
import { IntegerLike } from "./numeric";

export const BigNumFromString = coerce(instance(BigNumber), string(), value => {
  if (typeof value === "string") return new BigNumber(value, 10);
  throw new Error("invalid big num");
});

export const BigNumFromNumber = coerce(
  instance(BigNumber),
  IntegerLike,
  value => new BigNumber(value.toString(), 10),
);

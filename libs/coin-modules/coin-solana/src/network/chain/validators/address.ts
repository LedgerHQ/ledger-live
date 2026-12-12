import { type Address, isAddress } from "@solana/kit";
import { define } from "superstruct";

export const AddressFromString = define<Address>(
  "Address",
  value => typeof value === "string" && isAddress(value),
);

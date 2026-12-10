import { coerce, define, number, union } from "superstruct";

const bigintStruct = define<bigint>("bigint", value => typeof value === "bigint");

// Kit returns the integers of a jsonParsed account as bigint, outside of a short list of keypaths.
export const IntegerLike = union([number(), bigintStruct]);

export const IntegerFromRpc = coerce(number(), IntegerLike, value => Number(value));

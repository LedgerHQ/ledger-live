import { AccountExistenceSchema } from "@domain/entity-account-existence";
import type { MockReader } from "../families/types";

/** A mock account is used once it holds an asset: its mock history has operations exactly then. */
export const accountExistence: MockReader<"accountExistence"> = ({ balances }) =>
  AccountExistenceSchema.parse({ used: balances().some(row => row.balance !== "0") });

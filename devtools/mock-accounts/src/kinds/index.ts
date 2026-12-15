import type { MockReaders } from "../families/types";
import { receive } from "./receive";
import { accountExistence } from "./accountExistence";
import { accountGate } from "./accountGate";
import { assetGate } from "./assetGate";
import { balance } from "./balance";
import { balanceHistory } from "./balanceHistory";
import { operations } from "./operations";

/** The generic reader of each kind, for the families that do not answer it their own way. */
export const kinds: MockReaders = {
  balance,
  operations,
  balanceHistory,
  receive,
  accountExistence,
  accountGate,
  assetGate,
};

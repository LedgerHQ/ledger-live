import { assignToAccountRaw, makeAssignFromAccountRaw } from "@ledgerhq/coin-bitcoin/serialization";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";

/** Keeps the data of the legacy bridge in the accounts the generic bridge loads and saves. */
export default {
  assignFromAccountRaw: makeAssignFromAccountRaw(buildContext("bitcoin").logger),
  assignToAccountRaw,
};

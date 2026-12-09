import { AccountAssetGateSchema } from "@domain/entity-account-gate";
import type { MockReader } from "../families/types";
import { MockAssetGateQueryError } from "../errors";

/** No asset of a mock account needs an activation. */
export const assetGate: MockReader<"assetGate"> = (_context, query) => {
  if (!query) throw new MockAssetGateQueryError("assetGate needs an assetId");
  return AccountAssetGateSchema.parse({ assetId: query.assetId, gate: null });
};

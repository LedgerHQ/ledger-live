import { AccountGateResultSchema } from "@domain/entity-account-gate";
import type { MockReader } from "../families/types";

/** No mock account needs an onboarding. */
export const accountGate: MockReader<"accountGate"> = () =>
  AccountGateResultSchema.parse({ gate: null });

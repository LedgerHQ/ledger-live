import { withoutReplacedOperations } from "@ledgerhq/coin-zcash/logic/replacedOperations";
import type { WithoutReplacedOperations } from "LLM/utils/familyAccountSlots";

type ReplaceableOperation = Parameters<typeof withoutReplacedOperations>[0][number];

const zcashWithoutReplacedOperations: WithoutReplacedOperations = operations =>
  withoutReplacedOperations(
    operations as Array<(typeof operations)[number] & ReplaceableOperation>,
  );

export default zcashWithoutReplacedOperations;

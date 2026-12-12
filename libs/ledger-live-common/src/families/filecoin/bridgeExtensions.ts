import type { AccountBridgeExtensions } from "@ledgerhq/types-live";
import { FILECOIN_DUMMY_ADDRESS } from "@ledgerhq/coin-filecoin/constants";

const extensions: AccountBridgeExtensions = {
  getEstimationRecipient: () => FILECOIN_DUMMY_ADDRESS,
};

export default extensions;

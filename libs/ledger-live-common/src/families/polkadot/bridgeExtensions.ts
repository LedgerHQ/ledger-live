import type { AccountBridgeExtensions } from "@ledgerhq/types-live";
import { POLKADOT_NULL_ADDRESS } from "@ledgerhq/coin-polkadot/constants";

const extensions: AccountBridgeExtensions = {
  getEstimationRecipient: () => POLKADOT_NULL_ADDRESS,
};

export default extensions;

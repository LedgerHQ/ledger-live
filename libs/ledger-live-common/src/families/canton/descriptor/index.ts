import type { CoinDescriptor } from "../../../bridge/descriptor/types";

export const descriptor: CoinDescriptor = {
  send: {
    inputs: {},
    fees: {
      hasPresets: false,
      hasCustom: false,
    },
    errors: {
      userRefusedTransaction: "UserRefusedOnDevice",
    },
  },
};

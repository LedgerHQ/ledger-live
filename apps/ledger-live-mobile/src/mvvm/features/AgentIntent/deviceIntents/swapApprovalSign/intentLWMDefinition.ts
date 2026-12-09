import {
  signTransactionIntentWithResultDefinition,
  type SignTransactionIntentWithResultPlatformDefinition,
} from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { SignatureExtraProps } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/types";
import { SwapApprovalSignComponentLWM } from "./componentLWM";

export const swapApprovalSignIntentLWMDefinition: SignTransactionIntentWithResultPlatformDefinition<SignatureExtraProps> =
  {
    ...signTransactionIntentWithResultDefinition,
    component: SwapApprovalSignComponentLWM,
  };

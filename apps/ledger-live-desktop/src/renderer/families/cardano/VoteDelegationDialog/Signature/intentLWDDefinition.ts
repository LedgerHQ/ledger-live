import {
  signTransactionIntentWithResultDefinition,
  type SignTransactionIntentWithResultPlatformDefinition,
} from "@ledgerhq/live-common/intents/signTransactionIntent";
import { VoteDelegationIntentComponent } from "./VoteDelegationIntentComponent";
import type { VoteDelegationIntentExtraProps } from "./types";

export const voteDelegationIntentLWDDefinition: SignTransactionIntentWithResultPlatformDefinition<VoteDelegationIntentExtraProps> =
  {
    ...signTransactionIntentWithResultDefinition,
    component: VoteDelegationIntentComponent,
  };

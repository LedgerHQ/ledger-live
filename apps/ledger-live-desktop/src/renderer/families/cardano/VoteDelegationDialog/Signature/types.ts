import type { SignatureExtraProps } from "LLD/features/Send/screens/Signature/intents/signTransactionIntent/types";

export type VoteDelegationIntentExtraProps = SignatureExtraProps &
  Readonly<{ onOpenMyLedger: () => void }>;

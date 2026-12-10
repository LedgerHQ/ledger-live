import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type {
  AgentIntentCraft,
  AgentIntentRecordStatus,
  AgentIntentSignature,
  AgentIntentSignatureReceipt,
} from "@domain/entity-agent-intent";
import type {
  DeviceConnectionResult,
  Intent,
  IntentDefinition,
  IntentPlatformDefinition,
} from "@features/platform-device-intent";

export type AgentIntentSignSession = Pick<
  DeviceConnectionResult,
  "dmk" | "sessionId" | "connectedDevice"
>;

export type EvmTransactionSignature = Readonly<{ r: string; s: string; v: number }>;

/** `signal` aborts when the job is torn down: the signer must not start or keep a device action. */
type SignOnSession<Signature> = (
  session: AgentIntentSignSession,
  derivationPath: string,
  transaction: Uint8Array,
  signal: AbortSignal,
) => Promise<Signature>;

export type AgentIntentTransactionSigner =
  | Readonly<{ family: "evm"; signTransaction: SignOnSession<EvmTransactionSignature> }>
  | Readonly<{ family: "solana"; signTransaction: SignOnSession<Uint8Array> }>;

/** Requests to the Agent Intent BFF; they reject with an `AgentIntentRequestError`. */
export type AgentIntentSignRequests = Readonly<{
  craft: (signal: AbortSignal) => Promise<AgentIntentCraft>;
  submit: (
    signature: AgentIntentSignature,
    revision: AgentIntentCraft["revision"],
    signal: AbortSignal,
  ) => Promise<AgentIntentSignatureReceipt>;
  readStatus: (signal: AbortSignal) => Promise<AgentIntentRecordStatus>;
}>;

type SubmissionReceipt = Readonly<{ transactionId?: string }>;

export type AgentIntentSubmission = {
  current: SubmissionReceipt | null;
  inFlight: Promise<SubmissionReceipt> | null;
};

export type AgentIntentSignIntentInput = Readonly<{
  derivationPath: string;
  signer: AgentIntentTransactionSigner;
  requests: AgentIntentSignRequests;
  submission: AgentIntentSubmission;
}>;

export type AgentIntentBroadcastOutcome = "success" | "failed" | "pending";

export type AgentIntentSignStage = "craft" | "sign" | "submit";

export type AgentIntentSignIntentJobState =
  | Readonly<{ type: "crafting" }>
  | Readonly<{ type: "signing"; deviceModelId: DeviceModelId; deviceName: string }>
  | Readonly<{ type: "submitting" }>
  | Readonly<{ type: "broadcasting" }>
  | Readonly<{ type: "submitted"; transactionId?: string; outcome: AgentIntentBroadcastOutcome }>
  | Readonly<{ type: "refused" }>
  | Readonly<{ type: "error"; error: Error }>;

export type AgentIntentSignIntentResult =
  | Readonly<{
      type: "submitted";
      transactionId?: string;
      outcome: AgentIntentBroadcastOutcome;
    }>
  | Readonly<{ type: "refused"; error: Error }>
  | Readonly<{ type: "failed"; error: Error; stage: AgentIntentSignStage }>;

export type AgentIntentSignIntentDefinition = IntentDefinition<
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentInput,
  AgentIntentSignIntentResult
>;

export type AgentIntentSignIntentPlatformDefinition<ExtraProps = undefined> =
  IntentPlatformDefinition<
    AgentIntentSignIntentJobState,
    AgentIntentSignIntentInput,
    ExtraProps,
    AgentIntentSignIntentResult
  >;

export type AgentIntentSignIntent<ExtraProps = undefined> = Intent<
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentInput,
  ExtraProps,
  AgentIntentSignIntentResult
>;

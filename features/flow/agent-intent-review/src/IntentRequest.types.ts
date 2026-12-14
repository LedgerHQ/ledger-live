import type { AgentIntentId, AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import type { AssetAmount, TrackUsdRates } from "@features/platform-agent-intent";
import type { SwapProviderDisplay } from "./providers";

export type IntentRequestProps = Readonly<{
  intentId: AgentIntentId;
  onTitleChange: (title: string) => void;
  onReview: () => void;
  onReject: () => void;
  onOpenUrl: (url: string) => void;
  trackUsdRates: TrackUsdRates;
  estimatedFeeInBaseUnits?: string;
}>;

export type DisplayedValue = Readonly<{ amount: string; usdValue?: string }>;

export type RequestLeg = AssetAmount &
  Readonly<{ account: string; usdValue?: string; balance?: DisplayedValue }>;

export type RequestData =
  | Readonly<{
      kind: "swap";
      send: RequestLeg;
      receive: RequestLeg;
      provider: SwapProviderDisplay;
      description?: string;
    }>
  | Readonly<{
      kind: "send";
      send: RequestLeg;
      recipient: string;
      recipientAccount?: string;
      estimatedFee?: DisplayedValue;
      memo?: string;
      description?: string;
    }>
  | Readonly<{ kind: "unknown" }>;

export type RequestActions =
  | Readonly<{ kind: "pending"; onReview: () => void; onReject: () => void }>
  | Readonly<{
      kind: "resolved";
      status: AgentIntentRecordStatus;
      onOpenExplorer: (() => void) | undefined;
    }>;

export type IntentRequestViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{
      status: "ready";
      request: RequestData;
      actions: RequestActions;
    }>;

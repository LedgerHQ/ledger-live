import type { AgentIntentId, AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import type { AssetAmount, TrackUsdRates } from "@features/platform-agent-intent";
import type { SwapBlockReason } from "@features/platform-agent-intent/swap";
import type { SwapProviderDisplay } from "./providers";

export type LiveSwapQuoteProps = Readonly<{
  status: "pending" | "failed" | "answered";
  toAmount?: string;
  blockReason?: SwapBlockReason;
  attemptBlockReason?: SwapBlockReason;
  isRetrying: boolean;
  onRetry: () => void;
}>;

export type IntentRequestProps = Readonly<{
  intentId: AgentIntentId;
  onTitleChange: (title: string) => void;
  onReview: () => void;
  onReject: () => void;
  onOpenUrl: (url: string) => void;
  trackUsdRates: TrackUsdRates;
  estimatedFeeInBaseUnits?: string;
  liveSwapQuote?: LiveSwapQuoteProps;
}>;

export type DisplayedValue = Readonly<{ amount: string; usdValue?: string }>;

export type RequestLeg = AssetAmount &
  Readonly<{ account: string; usdValue?: string; balance?: DisplayedValue }>;

export type SwapQuoteUpdate = Readonly<{
  proposed: string;
  refreshed: string;
  changePercent?: number;
}>;

export type SwapBlock = Readonly<{
  reason: SwapBlockReason;
  retry?: Readonly<{ isRetrying: boolean; onRetry: () => void }>;
}>;

export type RequestData =
  | Readonly<{
      kind: "swap";
      send: RequestLeg;
      receive: RequestLeg;
      provider: SwapProviderDisplay;
      estimatedFee?: DisplayedValue;
      quoteUpdate?: SwapQuoteUpdate;
      block?: SwapBlock;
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
  | Readonly<{
      kind: "pending";
      onReview: () => void;
      onReject: () => void;
      isReviewDisabled?: boolean;
      isReviewLoading?: boolean;
    }>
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

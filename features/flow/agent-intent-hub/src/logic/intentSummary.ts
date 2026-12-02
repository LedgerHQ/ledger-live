import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import { assetTicker, nativeAsset } from "./assets";
import { formatBaseUnits, formatDecimal } from "./decimals";

export type AssetAmount = { ledgerId: string; ticker: string; amount: string };

export type IntentSummary =
  | { kind: "send"; id: string; agentPubkey: string; asset: AssetAmount }
  | { kind: "swap"; id: string; agentPubkey: string; from: AssetAmount; to: AssetAmount }
  | { kind: "unknown"; id: string; agentPubkey: string };

const TOKEN_TICKER = "token";

export function displayAmount({ amount, ticker }: AssetAmount): string {
  return `${amount} ${ticker}`;
}

export function summarizeIntent({ id, agentPubkey, intent }: AgentIntentRecord): IntentSummary {
  if (intent.type === "send") {
    const isNative = intent.asset.type === "native";
    const native = nativeAsset(intent.network);
    const decimals = isNative ? native.decimals : 0;
    return {
      kind: "send",
      id,
      agentPubkey,
      asset: {
        ledgerId: isNative ? intent.network : (intent.asset.assetReference ?? intent.network),
        ticker: isNative ? native.ticker : TOKEN_TICKER,
        amount: formatBaseUnits(intent.amount, decimals) ?? intent.amount,
      },
    };
  }
  if (intent.type === "swap") {
    return {
      kind: "swap",
      id,
      agentPubkey,
      from: swapLeg(intent.fromAsset, intent.fromAmount),
      to: swapLeg(intent.toAsset, intent.toAmount),
    };
  }
  return { kind: "unknown", id, agentPubkey };
}

function swapLeg(assetId: string, amount: string): AssetAmount {
  return {
    ledgerId: assetId,
    ticker: assetTicker(assetId),
    amount: formatDecimal(amount) ?? amount,
  };
}

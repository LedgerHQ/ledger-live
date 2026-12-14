import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import { assetTicker, nativeAsset } from "./assets";
import { baseUnitsToDecimal, formatBaseUnits, formatDecimal } from "./decimals";

export type AssetAmount = {
  ledgerId: string;
  ticker: string;
  amount: string;
  exactAmount?: string;
};

export type IntentSummary =
  | { kind: "send"; id: string; agentPubkey: string; asset: AssetAmount }
  | { kind: "swap"; id: string; agentPubkey: string; from: AssetAmount; to: AssetAmount }
  | { kind: "unknown"; id: string; agentPubkey: string };

export function displayAmount({ amount, ticker }: AssetAmount): string {
  return `${amount} ${ticker}`;
}

export function summarizeIntent({ id, agentPubkey, intent }: AgentIntentRecord): IntentSummary {
  if (intent.type === "send" && intent.asset.type === "native") {
    const native = nativeAsset(intent.network);
    return {
      kind: "send",
      id,
      agentPubkey,
      asset: {
        ledgerId: intent.network,
        ticker: native.ticker,
        amount: formatBaseUnits(intent.amount, native.decimals) ?? intent.amount,
        exactAmount: baseUnitsToDecimal(intent.amount, native.decimals),
      },
    };
  }
  if (intent.type === "swap") {
    return {
      kind: "swap",
      id,
      agentPubkey,
      from: decimalAssetAmount(intent.fromAsset, intent.fromAmount),
      to: decimalAssetAmount(intent.toAsset, intent.toAmount),
    };
  }
  return { kind: "unknown", id, agentPubkey };
}

export function decimalAssetAmount(assetId: string, amount: string): AssetAmount {
  return {
    ledgerId: assetId,
    ticker: assetTicker(assetId),
    amount: formatDecimal(amount) ?? amount,
    exactAmount: amount,
  };
}

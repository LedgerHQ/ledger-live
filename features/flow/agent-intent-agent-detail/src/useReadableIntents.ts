import { useMemo } from "react";
import type { AgentIntentPage } from "@domain/api-agent-intent";
import {
  summarizeIntent,
  useUsdValueOf,
  type AssetAmount,
  type TrackUsdRates,
} from "@features/platform-agent-intent";
import type { ProposalData } from "./types";

type ReadableIntent = Omit<ProposalData, "usdValue">;

function pricedAsset({ summary }: ReadableIntent): AssetAmount {
  return summary.kind === "send" ? summary.asset : summary.from;
}

export function useReadableIntents(
  pages: readonly AgentIntentPage[] | undefined,
  trackUsdRates: TrackUsdRates,
): Readonly<{ intents: readonly ProposalData[]; unavailableCount: number }> {
  const { readable, unavailableCount } = useMemo(() => {
    const loadedPages = pages ?? [];
    const summaries = loadedPages.flatMap(page =>
      page.intents.map(record => ({
        id: record.id,
        status: record.status,
        summary: summarizeIntent(record),
      })),
    );
    const readableIntents = summaries.filter(
      (intent): intent is ReadableIntent => intent.summary.kind !== "unknown",
    );
    const unreadableCount = loadedPages.reduce((count, page) => count + page.unreadable.length, 0);
    return {
      readable: readableIntents,
      unavailableCount: summaries.length - readableIntents.length + unreadableCount,
    };
  }, [pages]);
  const usdValueOf = useUsdValueOf(
    readable.map(intent => pricedAsset(intent).ledgerId),
    trackUsdRates,
  );

  return {
    intents: readable.map(intent => ({ ...intent, usdValue: usdValueOf(pricedAsset(intent)) })),
    unavailableCount,
  };
}

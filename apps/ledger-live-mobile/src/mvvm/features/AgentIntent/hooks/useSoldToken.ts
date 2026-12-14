import { useCallback, useEffect, useState } from "react";
import type { SoldTokenLookup } from "@features/platform-agent-intent/swap";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";

export type SoldToken = Readonly<{
  lookup: SoldTokenLookup;
  name: string | undefined;
  isRetrying: boolean;
  retry: () => void;
}>;

type Found = Readonly<{ assetId: string; lookup: SoldTokenLookup; name?: string }>;

const PENDING: SoldTokenLookup = { status: "pending" };

export function useSoldToken(assetId: string | undefined): SoldToken {
  const [found, setFound] = useState<Found>();
  const [attempt, setAttempt] = useState(0);
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    if (!assetId) return;
    let isCurrent = true;
    setIsFetching(true);
    getCryptoAssetsStore()
      .findTokenById(assetId)
      .then(
        (token): Found => ({
          assetId,
          lookup: { status: "resolved", contract: token?.contractAddress },
          name: token?.name,
        }),
        (): Found => ({ assetId, lookup: { status: "failed" } }),
      )
      .then(next => {
        if (!isCurrent) return;
        setFound(next);
        setIsFetching(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [assetId, attempt]);

  const retry = useCallback(() => setAttempt(count => count + 1), []);
  const isForThisAsset = found !== undefined && found.assetId === assetId;

  return {
    lookup: isForThisAsset ? found.lookup : PENDING,
    name: isForThisAsset ? found.name : undefined,
    isRetrying: isFetching,
    retry,
  };
}

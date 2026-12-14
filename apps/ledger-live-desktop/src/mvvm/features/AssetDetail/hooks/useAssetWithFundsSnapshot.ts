import { useEffect, useState } from "react";

type Snapshot = Readonly<{ assetKey: string | undefined; assetWithFunds: boolean }>;

export function useAssetWithFundsSnapshot({
  assetKey,
  isReady,
  assetWithFunds,
}: Readonly<{ assetKey: string | undefined; isReady: boolean; assetWithFunds: boolean }>):
  | boolean
  | undefined {
  const [snapshot, setSnapshot] = useState<Snapshot>();

  useEffect(() => {
    if (!isReady) return;
    setSnapshot(previous =>
      previous && previous.assetKey === assetKey ? previous : { assetKey, assetWithFunds },
    );
  }, [assetKey, isReady, assetWithFunds]);

  return snapshot && snapshot.assetKey === assetKey ? snapshot.assetWithFunds : undefined;
}

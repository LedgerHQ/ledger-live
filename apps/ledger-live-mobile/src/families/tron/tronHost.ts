import { useMemo } from "react";
import { useTronSuperRepresentatives } from "@ledgerhq/live-common/families/tron/react";
import type { TronCoinUIHost } from "@features/flow-coin-ui-tron";

const useSuperRepresentatives: TronCoinUIHost["useSuperRepresentatives"] = () => {
  const superRepresentatives = useTronSuperRepresentatives();
  return useMemo(
    () => superRepresentatives.map(({ address }, rank) => ({ address, rank })),
    [superRepresentatives],
  );
};

export const tronHost: TronCoinUIHost = { useSuperRepresentatives };

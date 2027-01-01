import React, { type ReactNode } from "react";
import { RecoverNewSeedRoutesView } from "./RecoverNewSeedRoutesView";
import { useRecoverNewSeedRoutesViewModel } from "./useRecoverNewSeedRoutesViewModel";

export { useRecoverNewSeedOpen } from "./useRecoverNewSeedRoutesViewModel";

/** Keep the setup route mounted while Recover uses its device. */
export function RecoverNewSeedRoutes({
  children,
  player,
}: Readonly<{ children: ReactNode; player: ReactNode }>) {
  const model = useRecoverNewSeedRoutesViewModel();
  return (
    <RecoverNewSeedRoutesView {...model} player={player}>
      {children}
    </RecoverNewSeedRoutesView>
  );
}

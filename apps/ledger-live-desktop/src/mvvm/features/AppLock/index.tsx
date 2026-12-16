import React from "react";
import { UnlockScreenView } from "./screens/Unlock/UnlockScreenView";
import { useUnlockScreenViewModel } from "./screens/Unlock/useUnlockScreenViewModel";

export type AppLockGateProps = Readonly<{
  children: React.ReactNode;
}>;

export function AppLockGate({ children }: AppLockGateProps): React.JSX.Element {
  const { isLocked, ...viewProps } = useUnlockScreenViewModel();

  if (isLocked) {
    return <UnlockScreenView {...viewProps} />;
  }

  return <>{children}</>;
}

export default AppLockGate;

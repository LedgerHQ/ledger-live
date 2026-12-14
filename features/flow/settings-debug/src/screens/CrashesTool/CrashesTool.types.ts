import type { ReactNode } from "react";

export type CrashesToolProps = Readonly<{
  onJsCrash: () => void;
  renderHandledError: (error: Error) => ReactNode;
}>;

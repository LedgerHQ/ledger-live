import type { ReactNode } from "react";

export type CustomLockScreenModel = "stax" | "europa" | "apex";

export type CustomLockScreenToolProps = Readonly<{
  launch: (model: CustomLockScreenModel) => void;
  renderAssets: (model: CustomLockScreenModel) => ReactNode;
}>;

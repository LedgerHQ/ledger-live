import type { ReactNode } from "react";

export type SettingsSectionProps = Readonly<{
  title?: string;
  appearance?: "surface" | "plain";
  children: ReactNode;
  testID?: string;
}>;

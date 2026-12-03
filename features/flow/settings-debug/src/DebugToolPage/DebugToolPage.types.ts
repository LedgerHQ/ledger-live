import type { ReactNode } from "react";
import type { DebugMenuHeaderViewProps } from "../components/DebugMenu/DebugMenuView.types";
import type { DebugScreenId } from "../model/debugCatalog";
import type { DebugNavigationPort } from "../ports";

export type DebugToolPageProps = Readonly<{
  tool: DebugScreenId<"desktop">;
  navigation: DebugNavigationPort;
  children: ReactNode;
  testID?: string;
}>;

export type DebugToolPageViewProps = Readonly<{
  header: DebugMenuHeaderViewProps;
  children: ReactNode;
  testID: string;
}>;

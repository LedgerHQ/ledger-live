import type { ReactNode } from "react";
import type { DebugSubheaderProps } from "../components/DebugSubheader.types";
import type { DebugScreenId } from "../model/debugCatalog";
import type { DebugNavigationPort } from "../ports";

export type DebugToolPageProps = Readonly<{
  tool: DebugScreenId<"desktop">;
  navigation: DebugNavigationPort;
  children: ReactNode;
  testID?: string;
}>;

export type DebugToolPageViewProps = Readonly<{
  header: DebugSubheaderProps;
  children: ReactNode;
  testID: string;
}>;

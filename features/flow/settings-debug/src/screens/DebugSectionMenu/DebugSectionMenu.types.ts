import type { ReactNode } from "react";
import type { DebugSectionId } from "../../model/debugCatalog";
import type { DebugPlatform } from "../../model/debugVocabulary";
import type { DebugPort } from "../../ports";

export type DebugSectionMenuProps = Readonly<{
  section: DebugSectionId;
  platform: DebugPlatform;
  port: DebugPort;
  /** Rows of the app, shown after the catalog rows in the same container. */
  children?: ReactNode;
  testID?: string;
}>;

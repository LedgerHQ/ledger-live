import type { DebugSectionId } from "../../model/debugCatalog";
import type { DebugPlatform } from "../../model/debugVocabulary";
import type { DebugPort } from "../../ports";

export type DebugSectionMenuProps = Readonly<{
  section: DebugSectionId;
  platform: DebugPlatform;
  port: DebugPort;
  testID?: string;
}>;

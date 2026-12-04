import type { DebugPlatform } from "../../model/debugVocabulary";
import type { DebugPort } from "../../ports";

export type DebugHubProps = Readonly<{
  platform: DebugPlatform;
  port: DebugPort;
  testID?: string;
}>;

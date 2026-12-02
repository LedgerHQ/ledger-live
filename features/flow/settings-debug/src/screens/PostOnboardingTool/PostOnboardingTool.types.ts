import type { PostOnboardingToolPort } from "../../ports";

export type PostOnboardingToolProps = Readonly<{
  port: PostOnboardingToolPort;
  /** Desktop shows a back arrow and the title; on mobile the navigation header has them. */
  onBack?: () => void;
  testID?: string;
}>;

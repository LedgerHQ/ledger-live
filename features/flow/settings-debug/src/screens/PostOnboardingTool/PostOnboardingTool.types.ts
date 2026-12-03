import type { PostOnboardingToolPort } from "../../ports";

export type PostOnboardingToolProps = Readonly<{
  port: PostOnboardingToolPort;
  testID?: string;
}>;

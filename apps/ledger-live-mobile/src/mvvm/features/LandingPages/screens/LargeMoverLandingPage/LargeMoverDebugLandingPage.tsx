import React from "react";
import { LargeMoverLandingPage } from ".";

type LargeMoverDebugLandingPageProps = React.ComponentProps<typeof LargeMoverLandingPage>;

export const LargeMoverDebugLandingPage = (props: LargeMoverDebugLandingPageProps) => (
  <LargeMoverLandingPage {...props} preferDismiss={false} />
);

import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-react";

import type { StateAnimation } from "../animations";
import { SpotAnimation } from "./SpotAnimation";

type StateLayoutProps = {
  animation: StateAnimation;
  loopAnimation: boolean;
  title: string;
  description?: string;
  /** Content under the texts, such as the device list. */
  children?: React.ReactNode;
  /** Action at the bottom of the screen. */
  footer?: React.ReactNode;
  testID: string;
};

export function StateLayout({
  animation,
  loopAnimation,
  title,
  description,
  children,
  footer,
  testID,
}: Readonly<StateLayoutProps>): React.ReactNode {
  const { colorScheme } = useTheme();

  return (
    <div
      className="mx-auto flex size-full w-400 animate-fade-in flex-col items-center"
      data-testid={testID}
    >
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-24">
        <SpotAnimation animation={animation} theme={colorScheme} loop={loopAnimation} />
        <div className="flex w-full flex-col items-center gap-8 text-center">
          <h2 className="heading-3-semi-bold text-base">{title}</h2>
          {description ? <p className="body-1 text-muted">{description}</p> : null}
        </div>
        {children}
      </div>
      <div className="flex min-h-48 w-full flex-col items-center pb-40">{footer}</div>
    </div>
  );
}

import React from "react";
import { SettingsSection } from "@features/flow-settings";
import { DebugSubheader } from "../components/DebugSubheader";
import type { DebugToolPageViewProps } from "./DebugToolPage.types";

export function DebugToolPageView({ header, children, testID }: DebugToolPageViewProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-8 pb-32 text-base" data-testid={testID}>
      <DebugSubheader {...header} />
      <SettingsSection>
        <div className="flex flex-col gap-8 [&_:where(.bg-surface)]:bg-muted">{children}</div>
      </SettingsSection>
    </div>
  );
}

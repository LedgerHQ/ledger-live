import React from "react";
import { DebugNavBar } from "../components/DebugNavBar";
import type { DebugToolPageViewProps } from "./DebugToolPage.types";

export function DebugToolPageView({ header, children, testID }: DebugToolPageViewProps) {
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-16 p-8 pb-16" data-testid={testID}>
      <DebugNavBar {...header} />
      {children}
    </section>
  );
}

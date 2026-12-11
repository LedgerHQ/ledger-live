import type { ReactNode } from "react";

export type TooltipToolLabelProps = Readonly<{ label: string; tooltip: string }>;

export type TooltipToolProps = Readonly<{
  /** Renders the app's tooltip label, the component under test. */
  renderTooltipLabel: (props: TooltipToolLabelProps) => ReactNode;
}>;

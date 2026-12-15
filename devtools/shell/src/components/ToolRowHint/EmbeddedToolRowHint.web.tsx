import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ledgerhq/lumen-ui-react";

type EmbeddedToolRowHintProps = Readonly<{
  hint: string;
  children: ReactNode;
}>;

export function EmbeddedToolRowHint({ hint, children }: EmbeddedToolRowHintProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">{children}</span>
      </TooltipTrigger>
      <TooltipContent side="left">{hint}</TooltipContent>
    </Tooltip>
  );
}

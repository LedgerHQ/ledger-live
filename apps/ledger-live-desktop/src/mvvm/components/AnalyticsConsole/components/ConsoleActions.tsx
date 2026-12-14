import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft, ArrowRight, Chart5 } from "@ledgerhq/lumen-ui-react/symbols";
import type { ConsolePosition } from "../types";

type ConsoleActionsProps = {
  position: ConsolePosition;
  onTogglePosition: () => void;
  onToggleVisibility: () => void;
};

export const ConsoleActions: React.FC<ConsoleActionsProps> = ({
  position,
  onTogglePosition,
  onToggleVisibility,
}) => (
  <div className="pointer-events-auto flex flex-col gap-4 self-end">
    <IconButton
      appearance="gray"
      size="xs"
      icon={position === "left" ? ArrowRight : ArrowLeft}
      aria-label="Toggle console position"
      onClick={onTogglePosition}
    />
    <IconButton
      appearance="gray"
      size="xs"
      icon={Chart5}
      aria-label="Toggle console visibility"
      onClick={onToggleVisibility}
    />
  </div>
);

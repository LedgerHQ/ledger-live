import React from "react";
import { useTranslation } from "@shared/i18n";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft, ArrowRight, Chart5 } from "@ledgerhq/lumen-ui-react/symbols";
import type { ConsolePosition } from "../AnalyticsConsoleView.types";

type ConsoleActionsProps = Readonly<{
  position: ConsolePosition;
  onTogglePosition: () => void;
  onToggleVisibility: () => void;
}>;

export function ConsoleActions({
  position,
  onTogglePosition,
  onToggleVisibility,
}: ConsoleActionsProps) {
  const { t } = useTranslation();

  return (
    <div className="pointer-events-auto flex flex-col gap-6 self-end">
      <IconButton
        appearance="base"
        size="xs"
        icon={position === "left" ? ArrowRight : ArrowLeft}
        aria-label={t("settings.debug.analyticsConsole.actions.togglePosition")}
        className="shadow-md"
        onClick={onTogglePosition}
      />
      <IconButton
        appearance="base"
        size="xs"
        icon={Chart5}
        aria-label={t("settings.debug.analyticsConsole.actions.toggleVisibility")}
        className="shadow-md"
        onClick={onToggleVisibility}
      />
    </div>
  );
}

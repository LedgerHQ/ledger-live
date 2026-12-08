import React from "react";
import { TooltipTool, type TooltipToolLabelProps } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import TooltipLabel from "~/components/TooltipLabel";

const renderTooltipLabel = ({ label, tooltip }: TooltipToolLabelProps) => (
  <TooltipLabel label={label} tooltip={tooltip} />
);

export function TooltipToolScreen() {
  return (
    <SettingsScrollView>
      <TooltipTool renderTooltipLabel={renderTooltipLabel} />
    </SettingsScrollView>
  );
}

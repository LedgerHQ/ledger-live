import { useTooltipToolLabels } from "../../copy/useTooltipToolLabels";
import type { TooltipToolProps } from "./TooltipTool.types";

export function useTooltipToolViewModel({ renderTooltipLabel }: TooltipToolProps) {
  const { title, label, tooltip } = useTooltipToolLabels();
  return { title, tooltipLabel: renderTooltipLabel({ label, tooltip }) };
}

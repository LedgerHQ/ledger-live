import { useStartTourToolLabels } from "../../copy/useStartTourToolLabels";
import type { StartTourToolProps } from "./StartTourTool.types";

export function useStartTourToolViewModel({
  onOpenProductTour,
  onOpenQ2Tour,
  onOpenQ3Tour,
}: StartTourToolProps) {
  const { productTour, q2Tour, q3Tour } = useStartTourToolLabels();
  return {
    rows: [
      { id: "productTour", ...productTour, onSelect: onOpenProductTour },
      { id: "q2Tour", ...q2Tour, onSelect: onOpenQ2Tour },
      { id: "q3Tour", ...q3Tour, onSelect: onOpenQ3Tour },
    ],
  };
}

import { useCallback, useMemo } from "react";
import { toast } from "@ledgerhq/lumen-ui-react";
import type { ToastsToolProps } from "../types";
import { getToastCaseGroups } from "./cases";
import type { ToastsViewProps } from "./ToastsView.types";

export function useToastsViewModel({ broadcast }: ToastsToolProps): ToastsViewProps {
  const groups = useMemo(() => getToastCaseGroups({ broadcast }), [broadcast]);
  const onDismissAll = useCallback(() => toast.dismissAll(), []);

  return { groups, onDismissAll };
}

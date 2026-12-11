import { useNetworkToolLabels } from "../../copy/useNetworkToolLabels";
import type { NetworkToolProps } from "./NetworkTool.types";

export function useNetworkToolViewModel({ checks }: NetworkToolProps) {
  return { ...useNetworkToolLabels(), checks };
}

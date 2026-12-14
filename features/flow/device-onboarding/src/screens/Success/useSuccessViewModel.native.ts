import type { SuccessScreenProps, SuccessViewProps } from "./types";
import { useSuccessKaraokeCopy } from "../../copy/useKaraokeCopy";

export function useSuccessViewModel({ onFinish }: SuccessScreenProps): SuccessViewProps {
  const copy = useSuccessKaraokeCopy();
  return { ...copy, onFinish };
}

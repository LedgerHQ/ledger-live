import type { UnseededSuccessScreenProps, UnseededSuccessViewProps } from "./types";
import { useUnseededSuccessKaraokeCopy } from "../../copy/useKaraokeCopy";

export function useUnseededSuccessViewModel({
  onDone,
}: UnseededSuccessScreenProps): UnseededSuccessViewProps {
  const copy = useUnseededSuccessKaraokeCopy();
  return { ...copy, onAction: onDone };
}

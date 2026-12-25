import type { UnseededSuccessScreenProps, UnseededSuccessWebViewProps } from "./types";
import { PHRASE_READING_MS } from "../../components/SuccessKaraoke/constants";
import { useUnseededSuccessKaraokeCopy } from "../../copy/useKaraokeCopy";

export function useUnseededSuccessViewModel({
  onDone,
}: UnseededSuccessScreenProps): UnseededSuccessWebViewProps {
  return { ...useUnseededSuccessKaraokeCopy(), autoAdvanceMs: PHRASE_READING_MS, onAction: onDone };
}

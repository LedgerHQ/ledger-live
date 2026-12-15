import { useUnseededIntroKaraokeCopy } from "../../copy/useKaraokeCopy";
import type { UnseededIntroWebScreenProps, UnseededIntroWebViewProps } from "./types";

const PHRASE_READING_MS = 2200;

export function useUnseededIntroViewModel({
  onFinish,
}: UnseededIntroWebScreenProps): UnseededIntroWebViewProps {
  return {
    ...useUnseededIntroKaraokeCopy(),
    autoAdvanceMs: PHRASE_READING_MS,
    onAction: onFinish,
  };
}

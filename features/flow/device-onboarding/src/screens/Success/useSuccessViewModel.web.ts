import type { SuccessScreenProps, SuccessWebViewProps } from "./types";
import { PHRASE_READING_MS } from "../../components/SuccessKaraoke/constants";
import { useSuccessKaraokeCopy } from "../../copy/useKaraokeCopy";

export function useSuccessViewModel({ onFinish }: SuccessScreenProps): SuccessWebViewProps {
  return { ...useSuccessKaraokeCopy(), autoAdvanceMs: PHRASE_READING_MS, onFinish };
}

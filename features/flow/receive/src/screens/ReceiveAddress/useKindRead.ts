import { useState } from "react";
import type { UseAccountDataResult } from "@features/platform-account-data";
import type { ReceiveKindRead } from "../../logic/toReceiveScreenState";

/** A read's error counts only once this screen asked for `readKey`: never a failure left by an earlier screen. */
export function useKindRead<T>(
  data: T | undefined,
  read: UseAccountDataResult,
  readKey: string,
): ReceiveKindRead<T> {
  const [requestedKey, setRequestedKey] = useState<string>();
  const isRequestedByScreen = requestedKey === readKey;
  const nextRequestedKey = read.pending || isRequestedByScreen ? readKey : undefined;
  if (nextRequestedKey !== requestedKey) setRequestedKey(nextRequestedKey);
  const isMissing = data === undefined;
  return {
    data,
    pending: read.pending,
    error: isMissing && isRequestedByScreen ? read.error : undefined,
  };
}

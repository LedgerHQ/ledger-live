import type { Observable } from "rxjs";
import { lastValueFrom } from "rxjs";
import { abortReason } from "@domain/api-account-data";

/** An aborted derivation rejects only once its device call settles, so the next one finds the device free. */
export function settledThenAborted<T>(
  source$: Observable<T>,
  signal: AbortSignal | undefined,
): Promise<T> {
  if (signal?.aborted) return Promise.reject(abortReason(signal));
  const throwIfAborted = () => {
    if (signal?.aborted) throw abortReason(signal);
  };
  return lastValueFrom(source$).then(
    value => {
      throwIfAborted();
      return value;
    },
    (error: unknown) => {
      throwIfAborted();
      throw error;
    },
  );
}

import { KEY_RING_FAILURE_CATEGORIES, type KeyRingFailureJobState } from "./jobState";
import type { KeyRingDeviceInitialization } from "../types";
import { classifyKeyRingError, KeyRingDeviceUnsupportedError } from "../errors";
import { toError } from "../internals/errors";

/**
 * Turns an error thrown by a key ring operation into the terminal `failed` state.
 *
 * Classifies the error by category, so an error that lost its prototype (serialized across a
 * bridge, or thrown by another copy of the SDK) still maps to its category. Any other error maps
 * to `unknown`. Call {@link isUserRefusedOnDevice} first: a refusal is not a failure.
 */
export function mapKeyRingErrorToFailure(error: unknown): KeyRingFailureJobState {
  const category = classifyKeyRingError(error);
  const reason = category && isFailureCategory(category) ? category : "unknown";
  return { type: "failed", reason, error: toError(error) };
}

/**
 * The terminal `failed` state, with the `device-unsupported` reason, of a run whose device
 * initialization is an OS feature the DIE input cannot express yet. The app reports it in place
 * of starting the executor, where it would report any other failure.
 *
 * @param initialization - The `os-feature` result of `getKeyRingDeviceInitialization`: the
 * feature the device lacks and, when known, the OS version that brings it.
 * @returns A `failed` job state whose `reason` is `device-unsupported` and whose `error` is a
 * `KeyRingDeviceUnsupportedError` naming the feature and the minimum OS version.
 *
 * @example
 * ```ts
 * if (initialization.kind === "os-feature") {
 *   intent.onJobStateChanged?.(keyRingDeviceUnsupportedFailure(initialization));
 * }
 * ```
 */
export function keyRingDeviceUnsupportedFailure(
  initialization: Extract<KeyRingDeviceInitialization, { kind: "os-feature" }>,
): KeyRingFailureJobState {
  const minimum = initialization.minimumOsVersion
    ? ` from OS ${initialization.minimumOsVersion}`
    : "";
  return mapKeyRingErrorToFailure(
    new KeyRingDeviceUnsupportedError(`The device needs ${initialization.feature}${minimum}`),
  );
}

/**
 * Whether the user refused the request on the device, which the job reports as
 * `device-rejected` so the app can offer a retry.
 */
export function isUserRefusedOnDevice(error: unknown): boolean {
  return classifyKeyRingError(error) === "user-refused";
}

const FAILURE_CATEGORIES: ReadonlySet<string> = new Set(KEY_RING_FAILURE_CATEGORIES);

function isFailureCategory(
  category: string,
): category is (typeof KEY_RING_FAILURE_CATEGORIES)[number] {
  return FAILURE_CATEGORIES.has(category);
}

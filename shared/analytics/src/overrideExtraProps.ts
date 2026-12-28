import type { Props } from "./types";

/** Reserved prop of an event: the comma separated names of its props that win over the app's extras. */
export const OVERRIDE_EXTRA_PROPS_KEY = "overrideExtraProps";

/**
 * Makes the given props of an event win over the extras of the app, which otherwise win over the
 * event's props. The reserved prop is read by `track` and `trackPage` and is never sent.
 *
 * @example
 * ```ts
 * track("my_event", overrideExtraProps({ platform: "lld" }, ["platform"]));
 * ```
 */
export function overrideExtraProps<T extends Props>(
  props: T,
  keys: readonly (keyof T & string)[],
): T & { [OVERRIDE_EXTRA_PROPS_KEY]: string } {
  return { ...props, [OVERRIDE_EXTRA_PROPS_KEY]: keys.join(",") };
}

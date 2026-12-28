import { OVERRIDE_EXTRA_PROPS_KEY } from "../overrideExtraProps";
import type { Props } from "../types";

/** The props to send, and those among them that win over the extras of the app. */
export function splitOverriddenProps(props: Props): { eventProps: Props; overridden: Props } {
  const { [OVERRIDE_EXTRA_PROPS_KEY]: names, ...eventProps } = props;
  const overridden: Props = {};
  if (typeof names === "string") {
    for (const name of names.split(",")) {
      if (name in eventProps) overridden[name] = eventProps[name];
    }
  }
  return { eventProps, overridden };
}

import { applyPropsFilter, resolveExtraProps } from "../registry";
import type { EventType, Props } from "../types";
import { deliver } from "./deliver";
import { publishEvent } from "./eventLog";
import { splitOverriddenProps } from "./splitOverriddenProps";

type TrackEvent = {
  kind: EventType;
  eventName: string;
  props: Props;
  mandatory?: boolean;
};

export async function trackEvent({
  kind,
  eventName,
  props: callerProps,
  mandatory = false,
}: TrackEvent) {
  const { eventProps: props, overridden } = splitOverriddenProps(callerProps);
  let filteredProps: Props;

  try {
    filteredProps = applyPropsFilter(props);
  } catch {
    publishEvent({ eventName, deliveryStatus: "failed_filter" });
    return;
  }

  let extraProps: Props;

  try {
    extraProps = (await resolveExtraProps(mandatory)) ?? {};
  } catch {
    publishEvent({
      eventName,
      eventProperties: filteredProps,
      eventPropertiesWithoutExtra: filteredProps,
      deliveryStatus: "failed_enrichment",
    });
    return;
  }

  let filteredExtras: Props;

  try {
    filteredExtras = applyPropsFilter({ ...props, ...extraProps, ...overridden });
  } catch {
    publishEvent({ eventName, deliveryStatus: "failed_filter" });
    return;
  }

  await deliver({
    type: kind,
    eventName,
    eventProperties: filteredExtras,
    eventPropertiesWithoutExtra: filteredProps,
  });
}

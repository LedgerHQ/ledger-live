import { applyPropsFilter, resolveExtraProps } from "../registry";
import type { EventType, Props } from "../types";
import { deliver } from "./deliver";
import { publishEvent } from "./eventLog";

/** The event's own props win over the app's extras, except `platform`: dashboards filter on the app's value. */
function mergeProps(props: Props, extraProps: Props): Props {
  const merged: Props = { ...extraProps, ...props };
  if ("platform" in extraProps) merged.platform = extraProps.platform;
  return merged;
}

type TrackEvent = {
  kind: EventType;
  eventName: string;
  props: Props;
  mandatory?: boolean;
};

export async function trackEvent({ kind, eventName, props, mandatory = false }: TrackEvent) {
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
    filteredExtras = applyPropsFilter(mergeProps(props, extraProps));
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

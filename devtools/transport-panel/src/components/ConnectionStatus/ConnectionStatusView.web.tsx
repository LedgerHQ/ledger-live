import { DotIndicator, Tag } from "@ledgerhq/lumen-ui-react";
import type { ConnectionStatusViewProps } from "./ConnectionStatusView.types";

function StatusDot() {
  return <DotIndicator size="sm" />;
}

export function ConnectionStatusView({ label, appearance }: Readonly<ConnectionStatusViewProps>) {
  return <Tag icon={StatusDot} label={label} appearance={appearance} size="sm" />;
}

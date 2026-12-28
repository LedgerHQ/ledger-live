import { cn } from "@ledgerhq/lumen-design-core/cn";
import type { ConnectionStatusViewProps } from "./ConnectionStatusView.types";

const DOT_COLOR: Record<ConnectionStatusViewProps["appearance"], string> = {
  gray: "bg-muted-strong",
  warning: "bg-warning-strong animate-pulse",
  success: "bg-success-strong",
  error: "bg-error-strong",
};

/** A coloured dot and a label, plain text so a toolbar can frame it like its buttons. */
export function ConnectionStatusView({ label, appearance }: Readonly<ConnectionStatusViewProps>) {
  return (
    <span className="flex min-w-0 items-center gap-8">
      <span aria-hidden className={cn("size-8 shrink-0 rounded-full", DOT_COLOR[appearance])} />
      <span className="truncate">{label}</span>
    </span>
  );
}

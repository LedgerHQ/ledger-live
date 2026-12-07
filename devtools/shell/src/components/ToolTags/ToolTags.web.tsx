import type { ComponentProps } from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import type { ToolKind } from "@devtools/registry";

type TagAppearance = NonNullable<ComponentProps<typeof Tag>["appearance"]>;

/** One color per layer of the package the tool inspects, from the product down to tooling. */
export const KIND_TAG_APPEARANCE: Record<ToolKind, TagAppearance> = {
  feature: "accent",
  entity: "accent-subtle",
  api: "accent-subtle",
  shared: "base",
  lib: "base",
  tool: "gray",
};

type ToolTagsProps = Readonly<{
  kind?: ToolKind;
  className?: string;
}>;

export function ToolTags({ kind, className }: ToolTagsProps) {
  if (!kind) return null;
  return (
    <div className={cn("flex items-center gap-8", className)}>
      <Tag label={kind} size="sm" appearance={KIND_TAG_APPEARANCE[kind]} />
    </div>
  );
}

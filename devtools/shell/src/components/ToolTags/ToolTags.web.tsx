import type { ComponentProps } from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import type { ToolKind } from "@devtools/registry";

type TagAppearance = NonNullable<ComponentProps<typeof Tag>["appearance"]>;

/** Muted appearances only, one per family: product, entity, API, then infrastructure kinds. */
export const KIND_TAG_APPEARANCE: Record<ToolKind, TagAppearance> = {
  feature: "accent-subtle",
  flow: "accent-subtle",
  entity: "success",
  api: "base",
  shared: "gray",
  lib: "gray",
  tool: "gray",
};

type KindTagProps = Readonly<{
  kind: ToolKind;
}>;

export function KindTag({ kind }: KindTagProps) {
  return <Tag label={kind} size="sm" appearance={KIND_TAG_APPEARANCE[kind]} />;
}

type ToolTagsProps = Readonly<{
  kind?: ToolKind;
  className?: string;
}>;

export function ToolTags({ kind, className }: ToolTagsProps) {
  if (!kind) return null;
  return (
    <div className={cn("flex items-center gap-8", className)}>
      <KindTag kind={kind} />
    </div>
  );
}

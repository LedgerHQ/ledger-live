import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import type { ToolKind } from "@devtools/registry";

type ToolRowProps = Readonly<{
  title: string;
  description?: string;
  kind?: ToolKind;
  onClick?: () => void;
}>;

export function ToolRow({ title, description, kind, onClick }: ToolRowProps) {
  return (
    <ListItem onClick={onClick} className="h-auto min-h-64 py-12">
      <ListItemLeading>
        <ListItemContent>
          <ListItemTitle>{title}</ListItemTitle>
          {description && <ListItemDescription>{description}</ListItemDescription>}
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <div className="flex items-center gap-8">
          {kind && <Tag label={kind} size="sm" appearance="gray" />}
          <ChevronRight size={20} className="text-muted" />
        </div>
      </ListItemTrailing>
    </ListItem>
  );
}

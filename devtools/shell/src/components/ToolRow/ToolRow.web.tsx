import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight } from "@ledgerhq/lumen-ui-react/symbols";
import type { ReactNode } from "react";
import type { ToolKind } from "@devtools/registry";
import { KindTag } from "../ToolTags/ToolTags";

type ToolRowProps = Readonly<{
  title: string;
  description?: string;
  kind?: ToolKind;
  hint?: ReactNode;
  onClick?: () => void;
}>;

export function ToolRow({ title, description, kind, hint, onClick }: ToolRowProps) {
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
          {kind && <KindTag kind={kind} />}
          {hint}
          <ChevronRight size={20} className="text-muted" />
        </div>
      </ListItemTrailing>
    </ListItem>
  );
}

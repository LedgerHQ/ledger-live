import type { MouseEvent } from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-react";
import type { ToolId } from "@devtools/registry";
import { KindTag } from "../../../components/ToolTags/ToolTags";
import type { ToolSearchResult } from "./useToolSearchDialogViewModel";

type ToolSearchResultItemProps = Readonly<{
  result: ToolSearchResult;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

export function ToolSearchResultItem({
  result: { id, label, category, kind },
  onOpen,
  onOpenInSplit,
}: ToolSearchResultItemProps) {
  const handleClick = (event: MouseEvent<HTMLDivElement>) =>
    event.shiftKey ? onOpenInSplit(id) : onOpen(id);

  return (
    <ListItem
      onClick={handleClick}
      className="select-none"
      data-testid={`tool-search-result-${id}`}
    >
      <ListItemLeading>
        <ListItemContent>
          <ListItemTitle>{label}</ListItemTitle>
          <ListItemDescription>{category}</ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
      {kind && (
        <ListItemTrailing>
          <KindTag kind={kind} />
        </ListItemTrailing>
      )}
    </ListItem>
  );
}

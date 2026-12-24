import { useEffect, useRef, type MouseEvent } from "react";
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
import type { ToolSearchResult } from "./useToolSearchViewModel";

type ToolSearchResultItemProps = Readonly<{
  result: ToolSearchResult;
  id: string;
  active: boolean;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

export function ToolSearchResultItem({
  result: { id: toolId, label, category, kind },
  id,
  active,
  onOpen,
  onOpenInSplit,
}: ToolSearchResultItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) =>
    event.shiftKey ? onOpenInSplit(toolId) : onOpen(toolId);

  return (
    <ListItem
      id={id}
      render={({ children, ...props }) => <button {...props}>{children}</button>}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ARIA combobox pattern: no native element fits a custom popover
      role="option"
      aria-selected={active}
      tabIndex={-1}
      active={active}
      ref={ref}
      onClick={handleClick}
      className="select-none"
      data-testid={`tool-search-result-${toolId}`}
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

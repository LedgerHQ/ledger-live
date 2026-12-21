import { useCallback, useMemo, useState } from "react";
import type { Tool, ToolId, ToolKind } from "@devtools/registry";
import type { useToolCatalog } from "../../../hooks";
import { useRecentTools } from "../../hooks/useRecentTools";

export type ToolSearchDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: Pick<ReturnType<typeof useToolCatalog>, "tools" | "findTool" | "search">;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

export type ToolSearchResult = Readonly<{
  id: ToolId;
  label: string;
  category: string;
  kind?: ToolKind;
}>;

const RECENT_HEADING = "Recent";
const NO_RECENT_TOOLS = "The tools you open show up here.";

const toResult = ({ id, label, category, kind }: Tool): ToolSearchResult => ({
  id,
  label,
  category,
  kind,
});

/** Each opening starts on the recent tools, while a closing dialog keeps its query on screen. */
function useQueryResetOnOpen(open: boolean) {
  const [query, setQuery] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setQuery("");
  }
  return [query, setQuery] as const;
}

export function useToolSearchDialogViewModel({
  open,
  onOpenChange,
  catalog: { tools, findTool, search },
  onOpen,
  onOpenInSplit,
}: ToolSearchDialogProps) {
  const [query, setQuery] = useQueryResetOnOpen(open);
  const { recentToolIds } = useRecentTools();
  const isSearching = query.trim().length > 0;

  const results = useMemo(() => {
    const matches = isSearching
      ? search(query).flatMap(entry => entry.tools)
      : recentToolIds.flatMap(id => findTool(id) ?? []);
    return matches.map(toResult);
  }, [isSearching, search, query, recentToolIds, findTool]);

  const openTool = useCallback(
    (id: ToolId, inSplit: boolean) => {
      if (inSplit) onOpenInSplit(id);
      else onOpen(id);
      onOpenChange(false);
    },
    [onOpen, onOpenInSplit, onOpenChange],
  );
  const onOpenTool = useCallback((id: ToolId) => openTool(id, false), [openTool]);
  const onOpenToolInSplit = useCallback((id: ToolId) => openTool(id, true), [openTool]);

  return {
    open,
    onOpenChange,
    query,
    onQueryChange: setQuery,
    placeholder: `Search ${tools.length} ${tools.length === 1 ? "tool" : "tools"}`,
    heading: isSearching ? undefined : RECENT_HEADING,
    results,
    emptyMessage: isSearching ? `No tool matches "${query.trim()}"` : NO_RECENT_TOOLS,
    onOpenTool,
    onOpenToolInSplit,
  };
}

export type ToolSearchDialogViewModel = ReturnType<typeof useToolSearchDialogViewModel>;

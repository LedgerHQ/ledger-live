import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Tool, ToolId, ToolKind } from "@devtools/registry";
import type { useToolCatalog } from "../../../hooks";
import { useRecentTools } from "../../hooks/useRecentTools";
import type { WorkspaceVariant } from "../../hooks/useWorkspaceVariant";
import { KEYBINDINGS, useKeybinding, useKeybindingsHandler } from "../../keybindings";

export type ToolSearchProps = Readonly<{
  variant: WorkspaceVariant;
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
const MAX_RECENT_TOOLS = 5;
const NO_RECENT_TOOLS = "The tools you open show up here.";

export const optionIdOf = (listboxId: string, toolId: ToolId) => `${listboxId}-${toolId}`;

const toResult = ({ id, label, category, kind }: Tool): ToolSearchResult => ({
  id,
  label,
  category,
  kind,
});

const NO_SELECTION = 0;

/** Each closing clears the query and the selection, so the next opening starts on the recent tools. */
function useSearchSession(open: boolean) {
  const [session, setSession] = useState({ query: "", selectedIndex: NO_SELECTION });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setSession({ query: "", selectedIndex: NO_SELECTION });
  }
  return {
    ...session,
    changeQuery: (query: string) => setSession({ query, selectedIndex: NO_SELECTION }),
    select: (selectedIndex: number) => setSession(current => ({ ...current, selectedIndex })),
  };
}

export function useToolSearchViewModel({
  open,
  onOpenChange,
  catalog: { tools, findTool, search },
  onOpen,
  onOpenInSplit,
  variant,
}: ToolSearchProps) {
  const { query, selectedIndex, changeQuery, select } = useSearchSession(open);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  useKeybinding(KEYBINDINGS.openSearch, event => {
    event.preventDefault();
    onOpenChange(true);
    inputRef.current?.focus();
  });
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  const { recentToolIds } = useRecentTools();
  const isSearching = query.trim().length > 0;

  const results = useMemo(() => {
    const matches = isSearching
      ? search(query).flatMap(entry => entry.tools)
      : recentToolIds.flatMap(id => findTool(id) ?? []).slice(0, MAX_RECENT_TOOLS);
    return matches.map(toResult);
  }, [isSearching, search, query, recentToolIds, findTool]);

  const activeIndex = Math.min(selectedIndex, Math.max(results.length - 1, 0));
  const moveSelection = (step: number) =>
    select((activeIndex + step + results.length) % results.length);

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

  const navigate = (event: KeyboardEvent, step: number) => {
    event.preventDefault();
    if (!open) onOpenChange(true);
    else if (results.length > 0) moveSelection(step);
  };
  const openSelected = (event: KeyboardEvent, inSplit: boolean) => {
    if (!open || results.length === 0) return;
    event.preventDefault();
    openTool(results[activeIndex].id, inSplit);
  };
  const onKeyDown = useKeybindingsHandler<HTMLInputElement>([
    [KEYBINDINGS.selectNextResult, event => navigate(event, 1)],
    [KEYBINDINGS.selectPreviousResult, event => navigate(event, -1)],
    [KEYBINDINGS.openSelectedResult, event => openSelected(event, false)],
    [KEYBINDINGS.openSelectedResultInSplit, event => openSelected(event, true)],
  ]);

  return {
    variant,
    open,
    onOpenChange,
    inputRef,
    listboxId,
    activeOptionId: results[activeIndex] && optionIdOf(listboxId, results[activeIndex].id),
    activeIndex,
    onKeyDown,
    query,
    onQueryChange: changeQuery,
    placeholder: `Search ${tools.length} ${tools.length === 1 ? "tool" : "tools"}`,
    heading: isSearching ? undefined : RECENT_HEADING,
    results,
    emptyMessage: isSearching ? `No tool matches "${query.trim()}"` : NO_RECENT_TOOLS,
    onOpenTool,
    onOpenToolInSplit,
  };
}

export type ToolSearchViewModel = ReturnType<typeof useToolSearchViewModel>;

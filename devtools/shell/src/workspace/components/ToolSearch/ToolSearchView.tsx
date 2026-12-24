import { cn } from "@ledgerhq/lumen-design-core/cn";
import {
  Divider,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchInput,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { KEYBINDINGS, formatKeybinding } from "../../keybindings";
import type { WorkspaceVariant } from "../../hooks/useWorkspaceVariant";
import { KbdHint } from "../KbdHint";
import { ToolSearchResultItem } from "./ToolSearchResultItem";
import { optionIdOf, type ToolSearchViewModel } from "./useToolSearchViewModel";

const TITLE = "Search tools";
/** Read at render, as the keys depend on the platform. */
const shortcutHints = () => [
  {
    keys: `${formatKeybinding(KEYBINDINGS.selectPreviousResult)}${formatKeybinding(KEYBINDINGS.selectNextResult)}`,
    action: "Navigate",
  },
  { keys: formatKeybinding(KEYBINDINGS.openSelectedResult), action: "Open" },
  { keys: formatKeybinding(KEYBINDINGS.openSelectedResultInSplit), action: "Open in split" },
];

const TRIGGER_CLASSES: Record<WorkspaceVariant, string> = {
  small: "w-full min-w-0",
  standard: "w-[240px] min-w-[200px] shrink",
  large: "w-[360px] min-w-[200px] shrink",
};

export function ToolSearchView({
  variant,
  inputRef,
  listboxId,
  activeOptionId,
  activeIndex,
  onKeyDown,
  open,
  onOpenChange,
  query,
  onQueryChange,
  placeholder,
  heading,
  results,
  emptyMessage,
  onOpenTool,
  onOpenToolInSplit,
}: Readonly<ToolSearchViewModel>) {
  return (
    <Popover
      overlay
      open={open}
      onOpenChange={(isOpen, { reason }) => {
        if (!isOpen && reason === "trigger-press") return;
        onOpenChange(isOpen);
      }}
    >
      <PopoverTrigger
        render={props => (
          <div
            {...props}
            tabIndex={-1}
            aria-haspopup={undefined}
            aria-expanded={undefined}
            className={cn(props.className, "relative", TRIGGER_CLASSES[variant])}
          >
            <SearchInput
              ref={inputRef}
              appearance="transparent"
              containerClassName="h-40"
              value={query}
              onKeyDown={onKeyDown}
              onChange={event => {
                onQueryChange(event.target.value);
                onOpenChange(true);
              }}
              placeholder={placeholder}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ARIA combobox pattern: no native element fits a custom popover
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={open ? activeOptionId : undefined}
              aria-label={TITLE}
              data-testid="workspace-top-bar-search"
            />
            {query.length === 0 && variant !== "small" && (
              <span className="pointer-events-none absolute inset-y-0 right-16 flex items-center">
                <KbdHint binding={KEYBINDINGS.openSearch} />
              </span>
            )}
          </div>
        )}
      />
      <PopoverContent
        side="bottom"
        align="start"
        width="fit"
        className="flex w-[var(--anchor-width)] flex-col"
        data-testid="tool-search-popover"
      >
        <div className="max-h-[480px] overflow-y-auto scrollbar-custom [scrollbar-gutter:stable]">
          {heading && <h3 className="px-8 pt-8 pb-4 body-3-semi-bold text-muted">{heading}</h3>}
          {results.length === 0 && (
            <output className="block py-24 text-center body-2 text-muted">{emptyMessage}</output>
          )}
          <div
            id={listboxId}
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ARIA combobox pattern: no native element fits a custom popover
            role="listbox"
            aria-label={TITLE}
            className="flex flex-col"
          >
            {results.map((result, index) => (
              <ToolSearchResultItem
                key={result.id}
                id={optionIdOf(listboxId, result.id)}
                active={index === activeIndex}
                result={result}
                onOpen={onOpenTool}
                onOpenInSplit={onOpenToolInSplit}
              />
            ))}
          </div>
        </div>
        <Divider />
        <div className="flex flex-wrap gap-x-16 gap-y-8 pt-12">
          {shortcutHints().map(({ keys, action }) => (
            <span key={action} className="flex items-center gap-8 body-3 text-muted">
              <Tag label={keys} size="sm" appearance="gray" />
              {action}
            </span>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

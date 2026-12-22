import type { SyntheticEvent } from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import {
  Divider,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchInput,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { KEYBINDINGS } from "../../keybindings";
import { KbdHint } from "../KbdHint";
import { ToolSearchResultItem } from "./ToolSearchResultItem";
import { optionIdOf, type ToolSearchViewModel } from "./useToolSearchViewModel";

const TITLE = "Search tools";
const SHORTCUT_HINTS = [
  { keys: "Click", action: "Open" },
  { keys: "⇧ Click", action: "Open in split" },
] as const;

export function ToolSearchView({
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
}: ToolSearchViewModel) {
  const stopToggleWhenOpen = (event: SyntheticEvent) => {
    if (open) event.stopPropagation();
  };

  return (
    <Popover overlay open={open} onOpenChange={isOpen => onOpenChange(isOpen)}>
      <PopoverTrigger
        render={props => (
          <div
            {...props}
            tabIndex={-1}
            aria-haspopup={undefined}
            aria-expanded={undefined}
            className={cn(props.className, "relative min-w-[240px] max-w-[450px] flex-auto")}
          >
            <div
              role="presentation"
              onClick={stopToggleWhenOpen}
              onPointerDown={stopToggleWhenOpen}
            >
              <SearchInput
                ref={inputRef}
                appearance="transparent"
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
            </div>
            {query.length === 0 && (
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
        <div className="flex gap-16 pt-12">
          {SHORTCUT_HINTS.map(({ keys, action }) => (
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

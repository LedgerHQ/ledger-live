import { DialogTitle } from "@radix-ui/react-dialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  Divider,
  SearchInput,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { ToolSearchResultItem } from "./ToolSearchResultItem";
import type { ToolSearchDialogViewModel } from "./useToolSearchDialogViewModel";

const TITLE = "Search tools";
const SHORTCUT_HINTS = [
  { keys: "Click", action: "Open" },
  { keys: "⇧ Click", action: "Open in split" },
] as const;

export function ToolSearchDialogView({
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
}: ToolSearchDialogViewModel) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} height="fixed">
      <DialogContent
        className="w-560"
        aria-describedby={undefined}
        data-testid="tool-search-dialog"
      >
        <DialogTitle className="sr-only">{TITLE}</DialogTitle>
        <div className="shrink-0 px-24 pt-24 pb-8">
          <SearchInput
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            placeholder={placeholder}
            aria-label={TITLE}
          />
        </div>
        <DialogBody className="mb-0 pb-8">
          {heading && <h3 className="px-8 pt-8 pb-4 body-3-semi-bold text-muted">{heading}</h3>}
          {results.length === 0 ? (
            <p className="py-24 text-center body-2 text-muted">{emptyMessage}</p>
          ) : (
            <div className="flex flex-col">
              {results.map(result => (
                <ToolSearchResultItem
                  key={result.id}
                  result={result}
                  onOpen={onOpenTool}
                  onOpenInSplit={onOpenToolInSplit}
                />
              ))}
            </div>
          )}
        </DialogBody>
        <Divider />
        <DialogFooter className="gap-16 pt-16">
          {SHORTCUT_HINTS.map(({ keys, action }) => (
            <span key={action} className="flex items-center gap-8 body-3 text-muted">
              <Tag label={keys} size="sm" appearance="gray" />
              {action}
            </span>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

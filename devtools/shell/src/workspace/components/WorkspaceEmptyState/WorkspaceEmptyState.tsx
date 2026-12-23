import { Button, Spot } from "@ledgerhq/lumen-ui-react";
import { Search } from "@ledgerhq/lumen-ui-react/symbols";
import { KEYBINDINGS, formatKeybinding } from "../../keybindings";

type WorkspaceEmptyStateProps = Readonly<{
  onSearch: () => void;
}>;

/** What the workspace shows when no tab is open. */
export function WorkspaceEmptyState({ onSearch }: WorkspaceEmptyStateProps) {
  return (
    <div
      data-testid="workspace-empty-state"
      className="flex size-full flex-col items-center justify-center gap-16 p-24 text-center"
    >
      <Spot icon={Search} />
      <div className="flex flex-col gap-4">
        <h2 className="heading-4-semi-bold text-base">No tool open</h2>
        <p className="body-2 text-muted">
          Pick a tool from the sidebar, or press{" "}
          <kbd>{formatKeybinding(KEYBINDINGS.openSearch)}</kbd> to search.
        </p>
      </div>
      <Button appearance="base" size="md" onClick={onSearch}>
        Search tools
      </Button>
    </div>
  );
}

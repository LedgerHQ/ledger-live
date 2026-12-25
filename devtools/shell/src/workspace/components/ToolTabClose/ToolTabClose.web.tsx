import { Close } from "@ledgerhq/lumen-ui-react/symbols";

type ToolTabCloseProps = Readonly<{
  label: string;
  onClose: () => void;
}>;

/**
 * Not a button: the segment around it already is one, and a button cannot hold a button. It takes
 * the mouse only and keeps the focus on the segment; the keyboard closes a tab with Delete.
 */
export function ToolTabClose({ label, onClose }: ToolTabCloseProps) {
  return (
    <span
      aria-hidden
      title={`Close ${label}`}
      data-testid="tool-tab-close"
      className="flex size-20 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-base-transparent-hover hover:text-base"
      onMouseDown={event => event.preventDefault()}
      onClick={event => {
        event.stopPropagation();
        onClose();
      }}
    >
      <Close size={16} />
    </span>
  );
}

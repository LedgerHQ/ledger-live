import { Tag } from "@ledgerhq/lumen-ui-react";
import { formatKeybinding, type Keybinding } from "../../keybindings";

type KbdHintProps = Readonly<{
  binding: Keybinding;
  className?: string;
}>;

/** The keys of a binding, `⌘K` on Apple platforms and `Ctrl K` elsewhere. Hidden from screen readers: the control it sits on already has a name. */
export function KbdHint({ binding, className }: KbdHintProps) {
  return (
    <span aria-hidden="true" className={className} data-testid="kbd-hint">
      <Tag label={formatKeybinding(binding)} size="sm" appearance="gray" />
    </span>
  );
}

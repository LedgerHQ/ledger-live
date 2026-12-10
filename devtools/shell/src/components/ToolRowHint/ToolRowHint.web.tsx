import { useCallback, useState } from "react";
import { Information } from "@ledgerhq/lumen-ui-react/symbols";
import { EmbeddedToolRowHint } from "./EmbeddedToolRowHint";
import { WindowToolRowHint } from "./WindowToolRowHint";

type ToolRowHintProps = Readonly<{
  hint: string;
}>;

/** An info icon that shows the hint on hover, from the document the row is mounted in: DevTools embedded in the app, or in a window of its own. */
export function ToolRowHint({ hint }: ToolRowHintProps) {
  const [isInOwnWindow, setIsInOwnWindow] = useState(false);
  const detectWindow = useCallback((node: HTMLSpanElement | null) => {
    if (node) setIsInOwnWindow(node.ownerDocument !== document);
  }, []);

  const Hint = isInOwnWindow ? WindowToolRowHint : EmbeddedToolRowHint;
  return (
    <span ref={detectWindow} className="inline-flex">
      <Hint hint={hint}>
        <Information size={16} className="text-muted" aria-label="Info" />
      </Hint>
    </span>
  );
}

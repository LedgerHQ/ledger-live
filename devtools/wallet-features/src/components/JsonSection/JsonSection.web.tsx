import { Button } from "@ledgerhq/lumen-ui-react";
import { copy } from "../../wallet-features/copy";
import { Section } from "../Section/Section";

export function JsonSection({
  json,
  isShown,
  onToggle,
}: Readonly<{ json: string; isShown: boolean; onToggle: () => void }>) {
  return (
    <Section title={copy.jsonTitle} description={copy.jsonDescription}>
      <div className="flex flex-col gap-8">
        <div>
          <Button appearance="gray" size="sm" onClick={onToggle}>
            {isShown ? copy.hideJson : copy.showJson}
          </Button>
        </div>
        {isShown && (
          <pre className="overflow-x-auto rounded-md bg-canvas-muted p-16 body-3 text-muted">
            {json}
          </pre>
        )}
      </div>
    </Section>
  );
}

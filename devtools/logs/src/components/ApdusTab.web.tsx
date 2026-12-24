import { Button } from "@ledgerhq/lumen-ui-react";
import { downloadText } from "../utils/browser";
import { Section } from "./Section";

export function ApdusTab({ apdus }: Readonly<{ apdus: readonly string[] }>) {
  const text = apdus.join("\n");
  return (
    <Section title={`APDUs (${apdus.length})`}>
      <Button
        size="sm"
        appearance="gray"
        className="self-start"
        onClick={() => downloadText("apdus", text)}
      >
        Download apdus
      </Button>
      <pre className="overflow-auto rounded-lg bg-muted p-16 font-mono body-4 text-base">
        <code>{text}</code>
      </pre>
    </Section>
  );
}

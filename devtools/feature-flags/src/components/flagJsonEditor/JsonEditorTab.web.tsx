import { Button, Clipboard, Divider, Tag } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";

export interface JsonEditorTabProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly isValidJson: boolean;
}

export function JsonEditorTab({ value, onChange, isValidJson }: JsonEditorTabProps) {
  const handleFormat = () => {
    try {
      onChange(JSON.stringify(JSON.parse(value), null, 2));
    } catch {
      // Keep current text when JSON is invalid.
    }
  };

  return (
    <>
      <textarea
        aria-invalid={!isValidJson}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        className={cn(
          "scrollbar-custom block h-[180px] w-full resize-none p-12 font-mono body-3 text-base outline-none transition-colors",
          isValidJson ? "bg-transparent" : "bg-error-transparent/30",
        )}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      <Divider />
      <div className="flex shrink-0 items-center justify-between gap-8 px-12 py-8">
        {isValidJson ? (
          <span className="body-4 text-muted">Valid JSON</span>
        ) : (
          <Tag size="sm" appearance="error" label="Invalid JSON" />
        )}
        <div className="flex items-center gap-8">
          <Button
            appearance="no-background"
            size="sm"
            disabled={!isValidJson}
            onClick={handleFormat}
          >
            Format
          </Button>
          <Clipboard
            value={value}
            render={({ handleCopy, Icon, statusLabel }) => (
              <Button appearance="no-background" size="sm" icon={Icon} onClick={handleCopy}>
                {statusLabel}
              </Button>
            )}
          />
        </div>
      </div>
    </>
  );
}

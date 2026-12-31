import { copy } from "../logs/copy";
import { ImportButton } from "./ImportButton";

export function EmptyState({ onImport }: Readonly<{ onImport: (file: File | undefined) => void }>) {
  return (
    <div className="flex flex-col items-center gap-16 rounded-lg border border-muted-subtle p-32 text-center">
      <h1 className="heading-3 text-base">{copy.importTitle}</h1>
      <p className="body-2 text-muted">{copy.importHint}</p>
      <ImportButton label={copy.importFile} onImport={onImport} />
    </div>
  );
}

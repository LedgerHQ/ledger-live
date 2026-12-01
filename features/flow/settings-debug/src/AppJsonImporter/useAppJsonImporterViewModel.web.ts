import { useCallback, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useAppJsonImporterLabels } from "./useAppJsonImporterLabels";
import type { AppJsonImporterProps, AppJsonImporterViewProps } from "./AppJsonImporter.types";

type ImportStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; importedCount: number; failedCount: number }
  | { kind: "error"; message: string };

const isJsonFile = (file: File) => file.name.endsWith(".json") || file.type === "application/json";

export function useAppJsonImporterViewModel({
  importAppJson,
  testID,
}: AppJsonImporterProps): AppJsonImporterViewProps {
  const labels = useAppJsonImporterLabels();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<ImportStatus>({ kind: "idle" });

  const processFile = useCallback(
    async (file: File) => {
      if (!isJsonFile(file)) {
        setStatus({ kind: "error", message: labels.invalidFileType });
        return;
      }
      setStatus({ kind: "loading" });
      try {
        const { importedCount, failedCount } = await importAppJson(await file.text());
        setStatus({ kind: "success", importedCount, failedCount });
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        setStatus({ kind: "error", message: labels.importFailed(message) });
      }
    },
    [importAppJson, labels],
  );

  const onFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) void processFile(file);
    },
    [processFile],
  );

  const onBrowse = useCallback(() => inputRef.current?.click(), []);

  const description = useMemo(() => {
    switch (status.kind) {
      case "idle":
        return labels.description;
      case "loading":
        return labels.importing;
      case "error":
        return status.message;
      case "success":
        return [
          labels.success(status.importedCount),
          status.failedCount > 0 ? labels.failed(status.failedCount) : undefined,
        ]
          .filter(Boolean)
          .join(" ");
    }
  }, [status, labels]);

  return {
    title: labels.title,
    description,
    buttonLabel: labels.button,
    isLoading: status.kind === "loading",
    inputRef,
    onBrowse,
    onFileChange,
    testID,
  };
}

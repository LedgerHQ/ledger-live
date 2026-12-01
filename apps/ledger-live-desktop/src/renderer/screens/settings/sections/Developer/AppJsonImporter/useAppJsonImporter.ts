import type { ChangeEvent, DragEvent } from "react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "LLD/hooks/redux";
import { importAppJsonFile, InvalidAppJsonError } from "./importAppJsonFile";
import type { ImportStatus } from "./types";

export function useAppJsonImporter() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [isDragOver, setIsDragOver] = useState(false);
  const [status, setStatus] = useState<ImportStatus>({ kind: "idle" });

  const processFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith(".json") && file.type !== "application/json") {
        setStatus({
          kind: "error",
          message: t("settings.developer.appJsonImporter.invalidFileType"),
        });
        return;
      }

      setStatus({ kind: "loading" });

      try {
        const { importedCount, failedEntries } = await importAppJsonFile(
          await file.text(),
          dispatch,
          t,
        );
        setStatus({
          kind: "success",
          fileName: file.name,
          accountCount: importedCount,
          failedEntries,
        });
      } catch (e: unknown) {
        if (e instanceof InvalidAppJsonError) {
          setStatus({ kind: "error", message: e.message });
          return;
        }
        const message =
          e instanceof Error ? e.message : t("settings.developer.appJsonImporter.unknownError");
        setStatus({
          kind: "error",
          message: t("settings.developer.appJsonImporter.importFailed", { message }),
        });
      }
    },
    [dispatch, t],
  );

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const onFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      e.target.value = "";
    },
    [processFile],
  );

  return {
    t,
    status,
    isDragOver,
    onDragOver,
    onDragLeave,
    onDrop,
    onFileChange,
  };
}

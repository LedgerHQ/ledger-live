import { useCallback, useRef, useState } from "react";
import { copy } from "../logs/copy";
import type { LogEntry } from "../model/logEntry";
import { parseLogs } from "../model/parseLogs";

export type ImportedLogs = Readonly<{ fileName: string; entries: readonly LogEntry[] }>;

type ImportState = Readonly<{ imported?: ImportedLogs; error?: string }>;

async function importLogs(file: File): Promise<ImportState> {
  let text: string;
  try {
    text = await file.text();
  } catch {
    return { error: copy.unreadable(file.name) };
  }
  try {
    return { imported: { fileName: file.name, entries: parseLogs(text) } };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { error: copy.unparsable(file.name, reason) };
  }
}

/** The file being read, of which there is one at a time. It never leaves this device. */
export function useImportedLogs() {
  const [state, setState] = useState<ImportState>({});
  const latestFile = useRef<File>(null);

  const onImport = useCallback(async (file: File | undefined) => {
    if (!file) return;
    latestFile.current = file;
    const next = await importLogs(file);
    if (latestFile.current === file) setState(next);
  }, []);

  const onClose = useCallback(() => {
    latestFile.current = null;
    setState({});
  }, []);

  return { ...state, onImport, onClose };
}

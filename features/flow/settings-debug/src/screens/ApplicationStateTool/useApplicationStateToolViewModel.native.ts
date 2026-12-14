import { useCallback, useState } from "react";
import cloneDeep from "lodash/cloneDeep";
import get from "lodash/get";
import set from "lodash/set";
import { useApplicationStateToolLabels } from "../../copy/useApplicationStateToolLabels";
import type { ApplicationStateToolProps, StateTree } from "./ApplicationStateTool.types";

type Editing = Readonly<{ path: string; type: "string" | "number" }>;

export function useApplicationStateToolViewModel({
  state,
  onConfirm,
  onExport,
  onDebug,
}: ApplicationStateToolProps) {
  const labels = useApplicationStateToolLabels();
  const [modifiedState, setModifiedState] = useState<StateTree>(() => cloneDeep(state));
  const [changedPaths, setChangedPaths] = useState<ReadonlySet<string>>(new Set());
  const [editing, setEditing] = useState<Editing | null>(null);
  const [draft, setDraft] = useState("");

  const hasChanges = changedPaths.size > 0;

  const applyValue = useCallback(
    (path: string, value: unknown) => {
      setModifiedState(current => ({ ...set(current, path, value) }));
      setChangedPaths(current => {
        const next = new Set(current);
        if (value === get(state, path)) next.delete(path);
        else next.add(path);
        return next;
      });
    },
    [state],
  );

  const onEdit = useCallback(
    (path: string, type?: string) => {
      const current = get(modifiedState, path);
      if (type === "boolean") {
        applyValue(path, !current);
      } else if (type === "string" || type === "number") {
        setDraft(String(current));
        setEditing({ path, type });
      }
    },
    [applyValue, modifiedState],
  );

  const onDraftChange = useCallback(
    (text: string) => {
      setDraft(text);
      if (!editing) return;
      const value = editing.type === "number" ? Number(text) : text;
      if (editing.type === "string" || (text.trim() !== "" && !Number.isNaN(value))) {
        applyValue(editing.path, value);
      }
    },
    [applyValue, editing],
  );

  const restore = useCallback(() => {
    if (hasChanges) {
      setModifiedState(cloneDeep(state));
      setChangedPaths(new Set());
    }
    setEditing(null);
  }, [hasChanges, state]);

  const confirm = useCallback(() => {
    onConfirm(modifiedState);
    setChangedPaths(new Set());
    setEditing(null);
  }, [modifiedState, onConfirm]);

  return {
    ...labels,
    info: hasChanges ? labels.unsavedInfo : labels.readInfo,
    infoAppearance: hasChanges ? ("warning" as const) : ("info" as const),
    modifiedState,
    hasChanges,
    isEditorOpen: editing !== null,
    draft,
    onEdit,
    onDraftChange,
    onConfirm: confirm,
    onRestore: restore,
    onExport,
    onDebug,
  };
}

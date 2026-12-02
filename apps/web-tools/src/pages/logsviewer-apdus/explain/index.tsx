import React, { useEffect, useState } from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { streamClaudeText } from "@shared/ai-claude";
import type { ApduRegistry, ExchangeGroup } from "../types";
import { createApiKeyVault, type ApiKeyVault, type KeyStorage } from "./apiKeyVault";
import { ExplainDialogView } from "./ExplainDialogView";
import { prepareExplanation } from "./prepareExplanation";
import { useExplainViewModel, type ExplainPorts } from "./useExplainViewModel";
import { writeClipboard } from "./writeClipboard";

export type ExplainSelectionProps = Readonly<{
  groups: readonly ExchangeGroup[];
  registry: ApduRegistry;
  deviceModelId?: string | null;
  canSelectAll: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  createVault?: () => ApiKeyVault;
}>;

const DEFAULT_PORTS: ExplainPorts = {
  prepare: input => prepareExplanation(input),
  streamText: request => streamClaudeText(request),
  writeClipboard: text => writeClipboard(text),
};

function readSessionStorage(): KeyStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const createSessionVault = (): ApiKeyVault => createApiKeyVault({ storage: readSessionStorage() });

export function ExplainSelection({
  groups,
  registry,
  deviceModelId,
  canSelectAll,
  onSelectAll,
  onClearSelection,
  createVault = createSessionVault,
}: ExplainSelectionProps) {
  const [vault] = useState(createVault);
  useEffect(() => {
    vault.restore();
    return () => vault.dropMemory();
  }, [vault]);

  const { selection, onOpen, ...dialog } = useExplainViewModel({
    groups,
    registry,
    deviceModelId,
    vault,
    ports: DEFAULT_PORTS,
  });

  return (
    <>
      <span className="body-3 text-muted">{selection.summary}</span>
      <Button appearance="gray" size="sm" disabled={!canSelectAll} onClick={onSelectAll}>
        Select all
      </Button>
      <Button appearance="accent" size="sm" disabled={!selection.canExplain} onClick={onOpen}>
        {selection.explainLabel}
      </Button>
      <Button
        appearance="gray"
        size="sm"
        disabled={!selection.canExplain}
        onClick={onClearSelection}
      >
        Clear
      </Button>
      <ExplainDialogView {...dialog} />
    </>
  );
}

import React, { memo, useCallback, type MouseEvent } from "react";
import { ObjectInspector } from "react-inspector";
import { Checkbox, IconButton, Tag } from "@ledgerhq/lumen-ui-react";
import { ChevronDown, ChevronUp } from "@ledgerhq/lumen-ui-react/symbols";
import type { StatusMessage } from "./types";
import type { ApduRowDetail, ApduRowModel, InspectorTheme } from "./useApdusTabViewModel";

export type ApduGroupRowProps = {
  row: ApduRowModel;
  inspectorTheme: InspectorTheme;
  onToggle: (id: string) => void;
  selected?: boolean;
  onToggleSelected?: (id: string) => void;
};

function messageText({ message, sources }: StatusMessage): string {
  return sources.length ? `${message} from ${sources.join(", ")}` : message;
}

function resultText({ statusWord, statusDetails }: ApduRowDetail): string {
  const messages = statusDetails.map(messageText).join("; ");
  if (statusWord === undefined) return messages;
  return messages ? `Status ${statusWord} (${messages})` : `Status ${statusWord}`;
}

function ApduResult({ detail }: { detail: ApduRowDetail }) {
  const text = resultText(detail);
  return text === "" ? null : (
    <span className="font-mono" data-testid="apdu-result">
      {text}
    </span>
  );
}

function ApduExchangeDetails({
  detail,
  inspectorTheme,
}: {
  detail: ApduRowDetail;
  inspectorTheme: InspectorTheme;
}) {
  return (
    <div
      className="flex flex-col gap-8 rounded-lg bg-muted p-12 body-4 break-all"
      data-testid="apdu-exchange-details"
      onClick={stopPropagation}
    >
      <ApduResult detail={detail} />
      <details data-testid="apdu-technical">
        <summary className="cursor-pointer">Technical details</summary>
        <div className="mt-4 flex flex-col gap-4 font-mono">
          {detail.request === undefined ? null : <span>{`=> ${detail.request}`}</span>}
          {detail.response === undefined ? null : <span>{`<= ${detail.response}`}</span>}
          <span>{`Origin: ${detail.originLabel}`}</span>
          {detail.candidates.length ? (
            <span>{`Candidates: ${detail.candidates.join(", ")}`}</span>
          ) : null}
          {detail.logHint === undefined ? null : <span>{`Log said: ${detail.logHint}`}</span>}
          {detail.chunkLabel === undefined ? null : <span>{detail.chunkLabel}</span>}
          <span className="text-muted">{detail.location}</span>
          {detail.kitResult === undefined ? null : (
            <ObjectInspector data={detail.kitResult} theme={inspectorTheme} expandLevel={2} />
          )}
        </div>
      </details>
    </div>
  );
}

function stopPropagation(event: MouseEvent<HTMLElement>) {
  event.stopPropagation();
}

function RowCheckbox({
  id,
  sentence,
  selected,
  onToggleSelected,
}: {
  id: string;
  sentence: string;
  selected: boolean;
  onToggleSelected: (id: string) => void;
}) {
  const handleSelected = useCallback(() => onToggleSelected(id), [onToggleSelected, id]);
  return (
    <span onClick={stopPropagation}>
      <Checkbox
        checked={selected}
        onCheckedChange={handleSelected}
        aria-label={`Select ${sentence}`}
      />
    </span>
  );
}

function ApduGroupRowComponent({
  row,
  inspectorTheme,
  onToggle,
  selected = false,
  onToggleSelected,
}: ApduGroupRowProps) {
  const { id } = row;
  const handleToggle = useCallback(() => onToggle(id), [onToggle, id]);

  return (
    <li
      className="flex cursor-pointer flex-col gap-8 rounded-lg border border-muted-subtle p-8"
      data-testid="apdu-row"
      onClick={handleToggle}
    >
      <div className="flex flex-wrap items-center gap-8" data-testid="apdu-row-header">
        {onToggleSelected === undefined ? null : (
          <RowCheckbox
            id={id}
            sentence={row.sentence}
            selected={selected}
            onToggleSelected={onToggleSelected}
          />
        )}
        {row.time === undefined ? null : (
          <span className="body-4 font-mono text-muted">{row.time}</span>
        )}
        <Tag size="sm" appearance={row.tone} label={row.appLabel} />
        <span className="min-w-0 flex-1 body-3 font-mono text-base break-all">{row.title}</span>
        <IconButton
          size="xs"
          appearance="no-background"
          icon={row.expanded ? ChevronUp : ChevronDown}
          aria-label={row.expanded ? "Hide details" : "Show details"}
          aria-expanded={row.expanded}
        />
      </div>
      <div className="flex flex-wrap gap-x-12 body-4 text-muted" data-testid="apdu-row-meta">
        {row.meta.map(item => (
          <span key={item}>{item}</span>
        ))}
      </div>
      <div className="flex flex-col body-3 text-base" data-testid="apdu-row-verdict">
        <span>{row.action}</span>
        <span>{row.verdict}</span>
      </div>
      {row.expanded
        ? row.details.map(detail => (
            <ApduExchangeDetails key={detail.id} detail={detail} inspectorTheme={inspectorTheme} />
          ))
        : null}
    </li>
  );
}

export const ApduGroupRow = memo(ApduGroupRowComponent);

import React, { useCallback, useId, useRef, type ChangeEvent } from "react";
import {
  Banner,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  Spinner,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { ApiKeyField } from "./ApiKeyField";
import { AnswerView, FactList } from "./AnswerView";
import {
  CONFIGURATION_HEADING,
  DIALOG_DESCRIPTION,
  DIALOG_TITLE,
  LEAK_SCAN_PASSED_TEXT,
  NOTHING_SENT_TEXT,
  PREPARING_TEXT,
  PREVIEW_HEADING,
  PROMPT_PART_LABELS,
  RESET_PROMPT_LABEL,
} from "./explainMessages";
import type { PromptPart } from "./promptEdits";
import type { CanaryHit } from "./redaction/types";
import type { ExplainPreview, ExplainViewModel } from "./useExplainViewModel";

export type ExplainDialogViewProps = Omit<ExplainViewModel, "selection" | "onOpen">;

const TEXTAREA_CLASS =
  "h-[calc(min(960px,94vh)*0.3)] w-full shrink-0 resize-none rounded-lg bg-muted p-12 body-4 font-mono whitespace-pre-wrap break-words text-base";

type ReadyPreview = Extract<ExplainPreview, { status: "ready" }>;

type PromptEditing = Pick<ExplainViewModel, "onEditPrompt" | "onResetPrompt">;

function BlockedPreview({ preview }: { preview: Extract<ExplainPreview, { status: "blocked" }> }) {
  return (
    <div className="flex flex-col gap-8">
      <Banner appearance="error" title={preview.message} description={preview.help ?? undefined} />
      <HitList hits={preview.hits} />
    </div>
  );
}

function HitList({ hits }: { hits: readonly CanaryHit[] }) {
  return hits.length ? (
    <ul aria-label="Leak scan hits" className="flex flex-col gap-4 body-3 font-mono">
      {hits.map((hit, index) => (
        <li key={`${index}:${hit.rule}`}>{`${hit.rule} in ${hit.where}: ${hit.excerpt}`}</li>
      ))}
    </ul>
  ) : null;
}

function PromptField({
  part,
  value,
  onEditPrompt,
}: {
  part: PromptPart;
  value: string;
  onEditPrompt: PromptEditing["onEditPrompt"];
}) {
  const id = useId();
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => onEditPrompt(part, event.target.value),
    [onEditPrompt, part],
  );
  return (
    <div className="flex flex-col gap-4">
      <label htmlFor={id} className="body-3-semi-bold text-base">
        {PROMPT_PART_LABELS[part]}
      </label>
      <textarea
        id={id}
        translate="no"
        spellCheck={false}
        className={TEXTAREA_CLASS}
        value={value}
        onChange={handleChange}
      />
    </div>
  );
}

function PromptColumn({
  preview,
  onEditPrompt,
  onResetPrompt,
}: PromptEditing & { preview: ExplainPreview }) {
  const edited = preview.status === "ready" && preview.edited;
  return (
    <section aria-label={PREVIEW_HEADING} className="flex min-w-0 flex-col gap-12">
      <div className="flex items-center gap-8">
        <h3 className="heading-5 flex-1 text-base">{PREVIEW_HEADING}</h3>
        <Button appearance="gray" size="sm" disabled={!edited} onClick={onResetPrompt}>
          {RESET_PROMPT_LABEL}
        </Button>
      </div>
      <PromptBody preview={preview} onEditPrompt={onEditPrompt} />
    </section>
  );
}

function PromptBody({
  preview,
  onEditPrompt,
}: Pick<PromptEditing, "onEditPrompt"> & { preview: ExplainPreview }) {
  if (preview.status === "preparing") {
    return (
      <div role="status" className="flex items-center gap-8 body-3 text-muted">
        <Spinner size={16} />
        <span>{PREPARING_TEXT}</span>
      </div>
    );
  }
  if (preview.status === "blocked") return <BlockedPreview preview={preview} />;
  return (
    <>
      <PromptField part="userTurn" value={preview.userTurn} onEditPrompt={onEditPrompt} />
      <PromptField part="systemPrompt" value={preview.systemPrompt} onEditPrompt={onEditPrompt} />
      {preview.appReference === null ? null : (
        <PromptField part="appReference" value={preview.appReference} onEditPrompt={onEditPrompt} />
      )}
    </>
  );
}

function CheckStatus({ check }: { check: ReadyPreview["check"] }) {
  if (check.status === "passed") {
    return <Tag appearance="success" size="sm" label={LEAK_SCAN_PASSED_TEXT} />;
  }
  return (
    <div className="flex flex-col gap-4">
      <Tag appearance="error" size="sm" label={check.message} />
      <span className="body-3 text-muted">{check.help}</span>
      <HitList hits={check.hits} />
    </div>
  );
}

function ConfigurationDetails({ preview }: { preview: ExplainPreview }) {
  if (preview.status !== "ready") return null;
  return (
    <>
      <p className="body-3 text-muted">{NOTHING_SENT_TEXT}</p>
      <FactList facts={preview.facts} label="Request facts" />
      <div className="flex flex-wrap items-center gap-8">
        <CheckStatus check={preview.check} />
      </div>
      {preview.notes.length ? (
        <ul className="flex flex-col gap-2 body-3 text-muted">
          {preview.notes.map(note => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

export function ExplainDialogView({
  open,
  onClose,
  onOpenChange,
  preview,
  onEditPrompt,
  onResetPrompt,
  apiKey,
  answer,
  canCopyPrompt,
  onCopyPrompt,
  promptCopyStatus,
  canSend,
  streaming,
  onSend,
  onStop,
}: ExplainDialogViewProps) {
  const { fieldGeneration, ...apiKeyField } = apiKey;
  const keyInputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const handleSend = useCallback(() => onSend(keyInputRef.current?.value), [onSend]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} height="fixed">
      <DialogContent className="h-[min(960px,94vh)] w-[min(1200px,calc(100%-2rem))]">
        <DialogHeader title={DIALOG_TITLE} description={DIALOG_DESCRIPTION} onClose={onClose} />
        <DialogBody className="grid grid-cols-1 gap-24 md:grid-cols-2 md:overflow-hidden">
          <div className="flex min-h-0 flex-col gap-12 md:overflow-y-auto">
            <PromptColumn
              preview={preview}
              onEditPrompt={onEditPrompt}
              onResetPrompt={onResetPrompt}
            />
          </div>
          <section
            aria-label={CONFIGURATION_HEADING}
            className="flex min-h-0 flex-col gap-12 md:overflow-y-auto"
          >
            <h3 className="heading-5 text-base">{CONFIGURATION_HEADING}</h3>
            <ConfigurationDetails preview={preview} />
            {answer === null ? null : <AnswerView {...answer} />}
            <div className="sticky bottom-0 mt-auto flex flex-col gap-12 bg-canvas-sheet py-8">
              <ApiKeyField key={fieldGeneration} {...apiKeyField} inputRef={keyInputRef} />
              <div className="flex flex-wrap items-center justify-end gap-8">
                {promptCopyStatus === null ? null : (
                  <span role="status" className="body-3 text-muted">
                    {promptCopyStatus}
                  </span>
                )}
                <Button
                  appearance="gray"
                  size="sm"
                  disabled={!canCopyPrompt}
                  onClick={onCopyPrompt}
                >
                  Copy redacted prompt
                </Button>
                {streaming ? (
                  <Button appearance="red" size="sm" onClick={onStop}>
                    Stop
                  </Button>
                ) : (
                  <Button appearance="accent" size="sm" disabled={!canSend} onClick={handleSend}>
                    Send to Claude
                  </Button>
                )}
              </div>
            </div>
          </section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

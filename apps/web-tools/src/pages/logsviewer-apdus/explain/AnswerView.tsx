import React, { useId } from "react";
import { Banner, Button, Spinner, Switch } from "@ledgerhq/lumen-ui-react";
import {
  ANALYSING_TEXT,
  LINKS_REMOVED_TEXT,
  SECRETS_WARNING_TEXT,
  SHOW_REAL_VALUES_LABEL,
  type Fact,
} from "./explainMessages";
import type { AnswerModel } from "./useExplainViewModel";

export type AnswerViewProps = AnswerModel;

export function FactList({ facts, label }: { facts: readonly Fact[]; label: string }) {
  return (
    <dl aria-label={label} className="flex flex-col gap-4 body-3">
      {facts.map(fact => (
        <div key={fact.label} className="flex gap-12">
          <dt className="w-160 shrink-0 text-muted">{fact.label}</dt>
          <dd className="min-w-0 font-mono text-base break-all">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AnswerView({
  waiting,
  text,
  showRealValues,
  canShowRealValues,
  onShowRealValuesChange,
  linksRemoved,
  mentionsSecrets,
  notice,
  served,
  canRetry,
  onRetry,
  canCopy,
  onCopyAnswer,
  copyStatus,
}: AnswerViewProps) {
  const switchId = useId();

  return (
    <section aria-label="Claude's answer" className="flex flex-col gap-12">
      {waiting ? (
        <div role="status" className="flex items-center gap-8 body-3 text-muted">
          <Spinner size={16} />
          <span>{ANALYSING_TEXT}</span>
        </div>
      ) : null}
      <pre
        aria-live="polite"
        translate="no"
        className="max-h-320 overflow-auto rounded-lg border border-muted-subtle p-12 body-3 whitespace-pre-wrap break-words text-base"
      >
        {text}
      </pre>
      <div className="flex items-center gap-8">
        <Switch
          id={switchId}
          size="sm"
          selected={showRealValues}
          disabled={!canShowRealValues}
          onChange={onShowRealValuesChange}
        />
        <label htmlFor={switchId} className="body-3 text-base">
          {SHOW_REAL_VALUES_LABEL}
        </label>
      </div>
      {linksRemoved ? <Banner appearance="warning" title={LINKS_REMOVED_TEXT} /> : null}
      {mentionsSecrets ? <Banner appearance="warning" title={SECRETS_WARNING_TEXT} /> : null}
      {notice === null ? null : <Banner appearance={notice.appearance} title={notice.title} />}
      {served.length ? <FactList facts={served} label="Served request" /> : null}
      <div className="flex flex-wrap items-center gap-8">
        {canRetry ? (
          <Button appearance="gray" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
        <Button appearance="gray" size="sm" disabled={!canCopy} onClick={onCopyAnswer}>
          Copy answer
        </Button>
        {copyStatus === null ? null : (
          <span role="status" className="body-3 text-muted">
            {copyStatus}
          </span>
        )}
      </div>
    </section>
  );
}

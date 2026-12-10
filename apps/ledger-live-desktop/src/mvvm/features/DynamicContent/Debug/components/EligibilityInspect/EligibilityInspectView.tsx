import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { TextFieldViewProps } from "../../BrazeToolsDialog.types";
import { TextFieldList } from "../TextFieldList";
import type { InspectCardStatus } from "./inspectCardStatus";

export type EligibilityInspectViewProps = Readonly<{
  snapshot: Readonly<{
    title: string;
    rows: readonly Readonly<{ state: string; enabled: boolean; text: string }>[];
  }>;
  funnel: Readonly<{ title: string; lines: readonly string[] }>;
  inject: Readonly<{
    title: string;
    fields: readonly TextFieldViewProps[];
    buttonLabel: string;
    onInject: () => void;
  }>;
  cardsSection: Readonly<{
    title: string;
    emptyText?: string;
    cards: readonly Readonly<{
      key: string;
      title: string;
      idLine: string;
      requiredStatesLine: string;
      status: Readonly<{ tone: InspectCardStatus["kind"]; text: string }>;
    }>[];
  }>;
}>;

const STATUS_TONE: Record<InspectCardStatus["kind"], string> = {
  blocked: "text-error",
  eligible: "text-success",
  "missing-id": "text-muted",
  unevaluated: "text-muted",
};

export function EligibilityInspectView({
  snapshot,
  funnel,
  inject,
  cardsSection,
}: EligibilityInspectViewProps) {
  return (
    <div className="flex flex-col gap-24">
      <section className="flex flex-col gap-8">
        <h3 className="heading-5-semi-bold text-base">{snapshot.title}</h3>
        {snapshot.rows.map(({ state, enabled, text }) => (
          <div key={state} className="flex justify-between body-2 text-base">
            <span>{state}</span>
            <span className={enabled ? "text-success" : "text-error"}>{text}</span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-8">
        <h3 className="heading-5-semi-bold text-base">{funnel.title}</h3>
        {funnel.lines.map(line => (
          <p key={line} className="body-2 text-base">
            {line}
          </p>
        ))}
      </section>

      <section className="flex flex-col gap-12">
        <h3 className="heading-5-semi-bold text-base">{inject.title}</h3>
        <TextFieldList fields={inject.fields} />
        <Button size="sm" appearance="accent" onClick={inject.onInject}>
          {inject.buttonLabel}
        </Button>
      </section>

      <section className="flex flex-col gap-8">
        <h3 className="heading-5-semi-bold text-base">{cardsSection.title}</h3>
        {cardsSection.emptyText ? (
          <p className="body-2 text-muted">{cardsSection.emptyText}</p>
        ) : (
          cardsSection.cards.map(({ key, title, idLine, requiredStatesLine, status }) => (
            <div key={key} className="flex flex-col gap-4">
              <p className="body-2 text-base">{title}</p>
              <p className="body-3 text-muted">{idLine}</p>
              <p className="body-3 text-muted">{requiredStatesLine}</p>
              <p className={`body-3 ${STATUS_TONE[status.tone]}`}>{status.text}</p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

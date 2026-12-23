import React from "react";
import {
  Button,
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-react";
import type { AddAccountViewProps } from "./AddAccountView.types";

export function AddAccountView({
  visible,
  scanning,
  pageBackground,
  title,
  rows,
  notice,
  continueLabel,
  canContinue,
  busy,
  onToggle,
  onContinue,
}: AddAccountViewProps) {
  if (scanning) {
    return (
      <section className="flex min-h-0 flex-1 flex-col gap-24" data-testid="add-account-scanning">
        {pageBackground}
        <header className="flex flex-col gap-8">
          <h2 className="heading-4-semi-bold text-base">{scanning.title}</h2>
          {scanning.foundText ? <p className="body-2 text-muted">{scanning.foundText}</p> : null}
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto [scrollbar-width:none]">
          {scanning.rows.map(row => (
            <ListItem key={row.accountUUID} data-testid={`add-account-found-${row.accountUUID}`}>
              <ListItemLeading>
                <ListItemContent>
                  <ListItemTitle>{row.title}</ListItemTitle>
                  <ListItemDescription>{row.detail}</ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
              <ListItemTrailing>
                <Checkbox className="pointer-events-none" checked tabIndex={-1} aria-hidden />
              </ListItemTrailing>
            </ListItem>
          ))}
        </div>
        <footer className="flex flex-col gap-8 pb-24">
          <Button
            appearance="gray"
            size="lg"
            isFull
            onClick={scanning.onStop}
            data-testid="add-account-stop"
          >
            {scanning.stopLabel}
          </Button>
        </footer>
      </section>
    );
  }
  if (!visible) return null;
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-24" data-testid="add-account-selection">
      {pageBackground}
      <header className="flex flex-col gap-8">
        <h2 className="heading-4-semi-bold text-base">{title}</h2>
        {notice ? <p className="body-2 text-muted">{notice}</p> : null}
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto [scrollbar-width:none]">
        {rows.map(row => (
          <ListItem
            key={row.accountUUID}
            active={row.selected}
            aria-pressed={row.selected}
            onClick={() => onToggle(row.accountUUID)}
            data-testid={`add-account-row-${row.accountUUID}`}
          >
            <ListItemLeading>
              <ListItemContent>
                <ListItemTitle>{row.title}</ListItemTitle>
                <ListItemDescription>{row.detail}</ListItemDescription>
              </ListItemContent>
            </ListItemLeading>
            <ListItemTrailing>
              <Checkbox
                className="pointer-events-none"
                checked={row.selected}
                tabIndex={-1}
                aria-hidden
              />
            </ListItemTrailing>
          </ListItem>
        ))}
      </div>
      <footer className="flex flex-col gap-8 pb-24">
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onContinue}
          disabled={!canContinue || busy}
          data-testid="add-account-continue"
        >
          {continueLabel}
        </Button>
      </footer>
    </section>
  );
}

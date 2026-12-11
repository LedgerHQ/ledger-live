import React from "react";
import {
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-react";
import type { AddAccountViewProps } from "./AddAccountView.types";

export function AddAccountView({
  visible,
  title,
  rows,
  notice,
  continueLabel,
  rescanLabel,
  backLabel,
  canContinue,
  busy,
  onToggle,
  onContinue,
  onRescan,
  onBack,
}: AddAccountViewProps) {
  if (!visible) return null;
  return (
    <section className="flex flex-col gap-8" data-testid="add-account-selection">
      <ListItemTitle>{title}</ListItemTitle>
      {notice ? <ListItemDescription>{notice}</ListItemDescription> : null}
      {rows.map(row => (
        <ListItem
          key={row.accountUUID}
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
        </ListItem>
      ))}
      <Button
        onClick={onContinue}
        disabled={!canContinue || busy}
        data-testid="add-account-continue"
      >
        {continueLabel}
      </Button>
      <Button appearance="gray" onClick={onRescan} disabled={busy} data-testid="add-account-rescan">
        {rescanLabel}
      </Button>
      <Button appearance="gray" onClick={onBack} disabled={busy} data-testid="add-account-back">
        {backLabel}
      </Button>
    </section>
  );
}

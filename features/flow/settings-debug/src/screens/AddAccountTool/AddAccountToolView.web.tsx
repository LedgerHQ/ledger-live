import React, { Fragment } from "react";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
} from "@ledgerhq/lumen-ui-react";
import { ADD_ACCOUNT_TOOL_TEST_IDS as TEST_IDS } from "./addAccountToolTestIds";
import type { AddAccountToolViewProps } from "./AddAccountToolView.types";

export function AddAccountToolView({
  currencyLabel,
  currencies,
  currencyId,
  addedLabel,
  leaveLabel,
  flow,
  onCurrency,
  onLeave,
  testID,
}: AddAccountToolViewProps) {
  return (
    <div className="flex flex-col gap-16 p-16" data-testid={testID}>
      <Select
        items={currencies}
        value={currencyId ?? ""}
        onValueChange={value => value !== null && onCurrency(value)}
      >
        <SelectTrigger
          label={currencyLabel}
          aria-label={currencyLabel}
          data-testid={TEST_IDS.currency}
        />
        <SelectContent>
          <SelectList
            renderItem={item => (
              <SelectItem key={item.value} value={item.value}>
                <SelectItemText>{item.label}</SelectItemText>
              </SelectItem>
            )}
          />
        </SelectContent>
      </Select>
      {addedLabel ? (
        <p className="body-2 text-base" data-testid={TEST_IDS.added}>
          {addedLabel}
        </p>
      ) : null}
      {flow ? (
        <Button appearance="gray" size="md" onClick={onLeave} data-testid={TEST_IDS.leave}>
          {leaveLabel}
        </Button>
      ) : null}
      {flow ? <Fragment key={flow.key}>{flow.node}</Fragment> : null}
    </div>
  );
}

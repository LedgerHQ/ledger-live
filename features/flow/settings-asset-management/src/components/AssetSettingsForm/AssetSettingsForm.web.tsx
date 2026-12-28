import React, { useCallback, useMemo, type FormEvent } from "react";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import type { AssetSettingsFormProps } from "./AssetSettingsForm.types";

export function AssetSettingsForm({
  labels,
  asset,
  draft,
  hasInvalidConfirmations,
  canConfirm,
  onDraftChange,
  onConfirm,
}: AssetSettingsFormProps) {
  const range = asset.confirmations;
  const unitItems = useMemo(
    () => asset.units.map(unit => ({ value: unit.id, label: unit.code })),
    [asset.units],
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (canConfirm) onConfirm();
    },
    [canConfirm, onConfirm],
  );

  return (
    <form className="flex flex-col gap-24 pt-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-16">
        {range && (
          <TextInput
            label={labels.confirmations}
            value={draft.confirmations}
            inputMode="numeric"
            hideClearButton
            status={hasInvalidConfirmations ? "error" : undefined}
            helperText={hasInvalidConfirmations ? labels.confirmationsHint(range) : undefined}
            onChange={event => onDraftChange({ confirmations: event.target.value })}
          />
        )}
        <Select
          items={unitItems}
          value={draft.unitId}
          onValueChange={unitId => {
            if (unitId !== null) onDraftChange({ unitId });
          }}
        >
          <SelectTrigger label={labels.unit} aria-label={labels.unit} />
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
      </div>
      <Button appearance="base" isFull disabled={!canConfirm} onClick={onConfirm}>
        {labels.confirm}
      </Button>
    </form>
  );
}

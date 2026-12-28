import React, { useCallback, useMemo, useState } from "react";
import {
  Box,
  Button,
  SelectList,
  SelectListContent,
  SelectListItem,
  SelectListItemText,
  SelectListTrigger,
  Text,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";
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
  const [isUnitListOpen, setIsUnitListOpen] = useState(false);
  const range = asset.confirmations;
  const selectedUnit = asset.units.find(unit => unit.id === draft.unitId);
  const unitItems = useMemo(
    () => asset.units.map(unit => ({ value: unit.id, label: unit.code })),
    [asset.units],
  );

  const handleToggleUnitList = useCallback(() => {
    setIsUnitListOpen(open => !open);
  }, []);

  const handleUnitChange = useCallback(
    (unitId: string | null) => {
      setIsUnitListOpen(false);
      if (unitId !== null) onDraftChange({ unitId });
    },
    [onDraftChange],
  );

  return (
    <Box lx={{ gap: "s24" }}>
      <Box lx={{ gap: "s16" }}>
        {range && (
          <TextInput
            label={labels.confirmations}
            value={draft.confirmations}
            keyboardType="number-pad"
            hideClearButton
            status={hasInvalidConfirmations ? "error" : undefined}
            helperText={hasInvalidConfirmations ? labels.confirmationsHint(range) : undefined}
            onChangeText={confirmations => onDraftChange({ confirmations })}
            testID="asset-settings-confirmations-input"
          />
        )}
        <SelectList items={unitItems} value={draft.unitId} onValueChange={handleUnitChange}>
          <SelectListTrigger
            label={labels.unit}
            onPress={handleToggleUnitList}
            testID="asset-settings-unit-trigger"
          >
            <Text typography="body2" lx={{ color: "base" }}>
              {selectedUnit?.code ?? draft.unitId}
            </Text>
          </SelectListTrigger>
          {isUnitListOpen ? (
            <SelectListContent
              renderItem={item => (
                <SelectListItem key={item.value} value={item.value}>
                  <SelectListItemText>{item.label}</SelectListItemText>
                </SelectListItem>
              )}
            />
          ) : null}
        </SelectList>
      </Box>
      <Button appearance="base" isFull disabled={!canConfirm} onPress={onConfirm}>
        {labels.confirm}
      </Button>
    </Box>
  );
}

import { useCallback, useMemo, useState } from "react";
import type { SettingsRowProps } from "@features/flow-settings";
import type { SettingsDebugLabels } from "../copy/useSettingsDebugLabels";
import type { SettingsDebugPort } from "../ports";

const MIN_MULTIPLIER = 0;
const MAX_MULTIPLIER = 10;

function parseMultiplier(text: string): number | undefined {
  if (text.trim() === "") return undefined;
  const multiplier = Number(text);
  const isInRange =
    Number.isFinite(multiplier) && multiplier >= MIN_MULTIPLIER && multiplier <= MAX_MULTIPLIER;
  return isInRange ? multiplier : undefined;
}

/** The `EIP1559_BASE_FEE_MULTIPLIER` row: a decimal typed in a field, written on Apply. */
export function useBaseFeeMultiplierRow(
  port: SettingsDebugPort,
  labels: SettingsDebugLabels,
): Readonly<SettingsRowProps & { id: "eip1559BaseFeeMultiplier" }> {
  const {
    values: { eip1559BaseFeeMultiplier },
    setValue,
  } = port;
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const text = draft ?? String(eip1559BaseFeeMultiplier);
  const multiplier = parseMultiplier(text);

  const onApply = useCallback(() => {
    if (multiplier === undefined) return;
    setValue({ key: "eip1559BaseFeeMultiplier", value: multiplier });
    setDraft(undefined);
  }, [multiplier, setValue]);

  return useMemo(
    () => ({
      id: "eip1559BaseFeeMultiplier",
      title: labels.eip1559BaseFeeMultiplier.title,
      description: labels.eip1559BaseFeeMultiplier.description,
      trailing: {
        type: "textInput",
        value: text,
        placeholder: labels.eip1559BaseFeeMultiplier.placeholder,
        onValueChange: setDraft,
        submit: {
          label: labels.eip1559BaseFeeMultiplier.apply,
          onSelect: onApply,
          disabled: multiplier === undefined || multiplier === eip1559BaseFeeMultiplier,
        },
      },
      testID: "settings-debug-eip1559-base-fee-multiplier",
    }),
    [labels, text, multiplier, eip1559BaseFeeMultiplier, onApply],
  );
}

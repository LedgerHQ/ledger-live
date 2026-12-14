import { useCallback, useState } from "react";
import type { TextFieldViewProps } from "../BrazeToolsDialog.types";

/** The values of a form of text inputs, and a one-line declaration of each of its fields. */
export function useTextForm<Key extends string>(initialValues: Readonly<Record<Key, string>>) {
  const [values, setValues] = useState(initialValues);

  const setField = useCallback(
    (key: Key, value: string) => setValues(current => ({ ...current, [key]: value })),
    [],
  );
  const reset = useCallback(
    (next: Readonly<Record<Key, string>> = initialValues) => setValues(next),
    [initialValues],
  );
  const field = (
    id: Key,
    label: string,
    placeholder: string,
    type?: "number",
  ): TextFieldViewProps => ({
    id,
    label,
    placeholder,
    type,
    value: values[id],
    onChange: value => setField(id, value),
  });

  return { values, field, setField, reset };
}

export type TextForm<Key extends string> = ReturnType<typeof useTextForm<Key>>;

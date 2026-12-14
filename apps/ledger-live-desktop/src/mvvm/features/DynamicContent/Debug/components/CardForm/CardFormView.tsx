import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { TextFieldViewProps } from "../../BrazeToolsDialog.types";
import { TextFieldList } from "../TextFieldList";

export type CardFormViewProps = Readonly<{
  fields: readonly TextFieldViewProps[];
  addLabel: string;
  dismissLabel: string;
  onAdd: () => void;
  onDismiss: () => void;
}>;

export function CardFormView({
  fields,
  addLabel,
  dismissLabel,
  onAdd,
  onDismiss,
}: CardFormViewProps) {
  return (
    <>
      <TextFieldList fields={fields} />
      <div className="flex flex-row gap-24">
        <Button size="sm" appearance="accent" onClick={onAdd}>
          {addLabel}
        </Button>
        <Button size="sm" appearance="red" onClick={onDismiss}>
          {dismissLabel}
        </Button>
      </div>
    </>
  );
}

import type { ReactElement } from "react";

type FormFieldBase = {
  path: string;
  label: string;
  description?: string;
  required: boolean;
  invalid: boolean;
};

export type TextFormField = FormFieldBase & {
  kind: "text";
  value: string;
  valueType: "string" | "number";
  autoFocus: boolean;
};

export type SwitchFormField = FormFieldBase & {
  kind: "switch";
  value: boolean;
};

export type ChoiceFormField = FormFieldBase & {
  kind: "choice";
  options: string[];
  selected: string[];
  multiple: boolean;
};

export type ListFormField = FormFieldBase & {
  kind: "list";
  values: string[];
  suggestions: string[];
  draft: string;
};

export type FormField = TextFormField | SwitchFormField | ChoiceFormField | ListFormField;

export type NetworkSection = { title: string; fields: TextFormField[] };

export type CreateLocalManifestProps = {
  /** Element that opens the dialog; the dialog then owns its open state. */
  trigger?: ReactElement;
  /** Controlled mode, when the opener lives elsewhere. */
  isOpen?: boolean;
  onClose?: () => void;
};

export type FieldHandlers = {
  onTextChange: (field: TextFormField, rawValue: string) => void;
  onSwitchChange: (path: string, value: boolean) => void;
  onChoiceToggle: (field: ChoiceFormField, option: string) => void;
  onListDraftChange: (path: string, draft: string) => void;
  onListAdd: (field: ListFormField, item: string) => void;
  onListRemove: (field: ListFormField, item: string) => void;
};

export type CreateLocalManifestViewProps = FieldHandlers & {
  trigger?: ReactElement;
  isOpen: boolean;
  onOpen: () => void;
  isDapp: boolean;
  fields: FormField[];
  dappFields: FormField[];
  networks: NetworkSection[];
  canSubmit: boolean;
  canRemoveNetwork: boolean;
  onClose: () => void;
  onSubmit: () => void;
  onToggleDapp: () => void;
  onAddNetwork: () => void;
  onRemoveNetwork: () => void;
};

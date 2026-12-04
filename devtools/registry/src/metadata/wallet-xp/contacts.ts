import { Category, ToolKind, type ToolMetadata } from "../../types";

export type { ContactsToolProps } from "@devtools/contacts";

export const contacts: ToolMetadata = {
  label: "Contacts",
  kind: ToolKind.FEATURE,
  category: Category.FEATURES_AND_FLOWS,
  owner: "Wallet XP",
  desc: "Toggle the Contacts feature flag, its parameters and the contacts data.",
  loader: () => import("@devtools/contacts"),
};

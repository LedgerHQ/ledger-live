import type { CardFormField } from "./components/CardForm/cardFormFields";
import type { TextForm } from "./components/useTextForm";

export const BRAZE_TOOLS_TABS = [
  "Inspect",
  "NotificationContentCard",
  "ActionContentCard",
  "PortfolioContentCard",
  "BottomPortfolioContentCard",
  "CategoryContentCard",
] as const;

export type BrazeToolsTab = (typeof BRAZE_TOOLS_TABS)[number];

export type CardFormKind = Exclude<BrazeToolsTab, "Inspect" | "CategoryContentCard">;

export type BrazeToolsTabViewProps = Readonly<{
  id: BrazeToolsTab;
  label: string;
}>;

export type BrazeToolsDialogProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
}>;

export type BrazeToolsDialogViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  tabs: readonly BrazeToolsTabViewProps[];
  activeTab: BrazeToolsTab;
  /** Kept here so the card forms share one draft while the tabs change. */
  cardDraft: TextForm<CardFormField>;
  onTabChange: (tab: BrazeToolsTab) => void;
  onClose: () => void;
}>;

export type TextFieldViewProps = Readonly<{
  id: string;
  label: string;
  placeholder: string;
  value: string;
  type?: "text" | "number";
  onChange: (value: string) => void;
}>;

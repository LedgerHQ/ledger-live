import React from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  SegmentedControl,
  SegmentedControlButton,
} from "@ledgerhq/lumen-ui-react";
import { CardForm } from "./components/CardForm";
import { EligibilityInspect } from "./components/EligibilityInspect";
import { HardwareCarouselBuilder } from "./components/HardwareCarouselBuilder";
import {
  BRAZE_TOOLS_TABS,
  type BrazeToolsDialogViewProps,
  type BrazeToolsTab,
} from "./BrazeToolsDialog.types";

const isTab = (value: string): value is BrazeToolsTab =>
  BRAZE_TOOLS_TABS.some(tab => tab === value);

function TabContent({
  tab,
  cardDraft,
}: Readonly<{ tab: BrazeToolsTab; cardDraft: BrazeToolsDialogViewProps["cardDraft"] }>) {
  switch (tab) {
    case "Inspect":
      return <EligibilityInspect />;
    case "CategoryContentCard":
      return <HardwareCarouselBuilder />;
    default:
      return <CardForm kind={tab} draft={cardDraft} />;
  }
}

export function BrazeToolsDialogView({
  isOpen,
  title,
  tabs,
  activeTab,
  cardDraft,
  onTabChange,
  onClose,
}: BrazeToolsDialogViewProps) {
  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent
        className="h-[80vh] w-[900px] max-w-[95vw]"
        aria-describedby={undefined}
        data-testid="braze-tools-dialog"
      >
        <DialogHeader density="compact" title={title} onClose={onClose} />
        <DialogBody className="min-h-0 flex-1 gap-24 overflow-y-auto px-24 pb-24">
          <SegmentedControl
            selectedValue={activeTab}
            onSelectedChange={value => isTab(value) && onTabChange(value)}
            appearance="background"
            tabLayout="fit"
            className="shrink-0"
            aria-label={title}
          >
            {tabs.map(({ id, label }) => (
              <SegmentedControlButton key={id} value={id}>
                {label}
              </SegmentedControlButton>
            ))}
          </SegmentedControl>
          <TabContent tab={activeTab} cardDraft={cardDraft} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

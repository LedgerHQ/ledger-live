import React from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { Search } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { INFO_STATE_TOOL_TEST_IDS } from "./infoStateToolTestIds";
import type {
  InfoStateControlSectionViewProps,
  InfoStatePreviewViewProps,
  InfoStateToolViewProps,
} from "./InfoStateTool.types";

function ControlSection({ title, controls }: InfoStateControlSectionViewProps) {
  return (
    <div className="flex flex-col gap-8">
      <span className="body-2 text-muted">{title}</span>
      <div className="flex flex-row flex-wrap gap-8">
        {controls.map(({ id, label, selected, onPress }) => (
          <Button key={id} appearance={selected ? "base" : "gray"} size="sm" onClick={onPress}>
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function PreviewInfoState({
  preset,
  content,
  testID,
}: Pick<InfoStatePreviewViewProps, "preset" | "content" | "testID">) {
  switch (preset) {
    case "illustration":
      return (
        <InfoState
          {...content}
          preset="illustration"
          illustration={<div className="h-full w-full rounded-sm bg-muted" />}
          testID={testID}
        />
      );
    case "spot":
      return <InfoState {...content} preset="spot" spotProps={{ icon: Search }} testID={testID} />;
    case "success":
      return <InfoState {...content} preset="success" testID={testID} />;
    case "error":
      return <InfoState {...content} preset="error" testID={testID} />;
    case "info":
      return <InfoState {...content} preset="info" testID={testID} />;
    case "text":
      return <InfoState {...content} preset="text" testID={testID} />;
  }
}

function PreviewDialog({
  open,
  onOpenChange,
  preset,
  content,
  containerTestID,
  testID,
}: InfoStatePreviewViewProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] overflow-hidden" data-testid={containerTestID}>
        <DialogBackgroundToneProvider>
          <DialogHeader density="compact" onClose={() => onOpenChange(false)} />
          <DialogBody className="px-24 pb-24">
            <PreviewInfoState preset={preset} content={content} testID={testID} />
          </DialogBody>
        </DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
}

export function InfoStateToolView({
  intro,
  controlsTitle,
  sections,
  openPreview,
  openCyclePreview,
  preview,
  cyclePreview,
  testID,
}: InfoStateToolViewProps) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-16 px-4" data-testid={testID}>
        <p className="body-2 text-muted">{intro}</p>

        <section className="flex w-full flex-col gap-16 rounded-lg bg-surface p-16">
          <h2 className="body-2-semi-bold text-base">{controlsTitle}</h2>

          {sections.map(section => (
            <ControlSection key={section.title} {...section} />
          ))}

          <Button
            appearance="base"
            size="lg"
            onClick={openPreview.onPress}
            data-testid={INFO_STATE_TOOL_TEST_IDS.openPreview}
          >
            {openPreview.label}
          </Button>

          <Button
            appearance="gray"
            size="lg"
            onClick={openCyclePreview.onPress}
            data-testid={INFO_STATE_TOOL_TEST_IDS.openCyclePreview}
          >
            {openCyclePreview.label}
          </Button>
        </section>
      </main>

      <PreviewDialog {...preview} />
      <PreviewDialog {...cyclePreview} />
    </>
  );
}

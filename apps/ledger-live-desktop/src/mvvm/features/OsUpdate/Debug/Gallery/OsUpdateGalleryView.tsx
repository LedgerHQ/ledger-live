import React, { useEffect, useState } from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import {
  CloseConfirmation,
  OsUpdateStep,
  WhatsNewScreen,
} from "@features/flow-device-os-update/web";
import { type OsUpdateStepProps } from "@features/platform-device-os-update";
import { progressPresets, updateCounts } from "./fixtures";
import type { Preview } from "./previews";
import type { OsUpdateGalleryViewModel } from "./useOsUpdateGalleryViewModel";

export function OsUpdateGalleryView(viewModel: Readonly<OsUpdateGalleryViewModel>) {
  const { preview, previewKey } = viewModel;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-8 pb-16" data-testid="os-update-gallery">
      <header className="mb-14 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 py-6">
        <div className="flex min-w-0 justify-start">
          <Button size="sm" appearance="no-background" onClick={viewModel.onBack} icon={ArrowLeft}>
            Back
          </Button>
        </div>
        <span className="heading-2-semi-bold text-center text-base">OS update gallery</span>
        <div aria-hidden className="min-w-0" />
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-16 px-4">
        <section className="flex flex-col gap-16 rounded-lg bg-surface p-16">
          <Choices
            title="Device"
            options={viewModel.models.map(({ modelId, label }) => ({ value: modelId, label }))}
            selected={viewModel.modelId}
            onSelect={viewModel.onSelectModel}
          />
          <Choices
            title="OS updates"
            options={updateCounts.map(count => ({
              value: count,
              label: count === 1 ? "1 update" : `${count} updates`,
            }))}
            selected={viewModel.updateCount}
            onSelect={viewModel.onSelectUpdateCount}
          />
          <Choices
            title="Progress"
            options={progressPresets.map(progress => ({
              value: progress,
              label: `${Math.round(progress * 100)}%`,
            }))}
            selected={viewModel.progress}
            onSelect={viewModel.onSelectProgress}
          />
        </section>
        <section className="flex flex-col gap-16 rounded-lg bg-surface p-16">
          {viewModel.previewGroups.map(group => (
            <Choices
              key={group.title}
              title={group.title}
              options={group.previews.map(groupPreview => ({
                value: groupPreview,
                label: groupPreview.label,
              }))}
              onSelect={viewModel.onSelectPreview}
            />
          ))}
        </section>
      </main>
      {preview ? <PreviewContent key={previewKey} {...viewModel} preview={preview} /> : null}
    </div>
  );
}

function PreviewContent({
  preview,
  step,
  whatsNewProps,
  onClosePreview,
}: Readonly<OsUpdateGalleryViewModel & { preview: Preview }>) {
  switch (preview.kind) {
    case "step":
      return step ? (
        <>
          <SeededOsUpdateStep props={step.props} backgroundProps={step.backgroundProps} />
          <CloseConfirmation
            isOpen={step.isCloseConfirmationOpen}
            onContinue={onClosePreview}
            onCancel={onClosePreview}
          />
        </>
      ) : null;
    case "whatsNew":
      return <WhatsNewScreen {...whatsNewProps} />;
    default: {
      const unhandled: never = preview;
      return unhandled;
    }
  }
}

/**
 * Shows the progress state the orchestrator reports before the previewed one for a single render,
 * so the screen behind a modal keeps a filled bar and the success screen gets its finishing animation.
 */
function SeededOsUpdateStep({
  props,
  backgroundProps,
}: Readonly<{ props: OsUpdateStepProps; backgroundProps: OsUpdateStepProps | undefined }>) {
  const [isSeeded, setIsSeeded] = useState(backgroundProps === undefined);
  useEffect(() => setIsSeeded(true), []);

  return <OsUpdateStep {...(isSeeded || !backgroundProps ? props : backgroundProps)} />;
}

function Choices<T>({
  title,
  options,
  selected,
  onSelect,
}: Readonly<{
  title: string;
  options: readonly Readonly<{ value: T; label: string }>[];
  selected?: T;
  onSelect: (value: T) => void;
}>) {
  return (
    <div className="flex flex-col gap-8">
      <span className="body-2-semi-bold text-base">{title}</span>
      <div className="flex flex-row flex-wrap gap-8">
        {options.map(({ value, label }) => (
          <Button
            key={label}
            size="sm"
            appearance={value === selected ? "base" : "gray"}
            onClick={() => onSelect(value)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import { AnimationPreview } from "./components/AnimationPreview";
import { LottieSelect } from "./components/LottieSelect";
import { COPY } from "./copy";
import type { LottieDebuggerViewProps } from "./useLottieDebuggerViewModel";

export function LottieDebuggerView({
  summary,
  modelItems,
  animationItems,
  modelId,
  animationKey,
  lightAnimation,
  darkAnimation,
  onSelectModel,
  onSelectAnimationKey,
  onBack,
}: LottieDebuggerViewProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col p-8 pb-16" data-testid="lottie-debugger">
      <header className="mb-14 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 py-6">
        <div className="flex min-w-0 justify-start">
          <Button size="sm" appearance="no-background" onClick={onBack} icon={ArrowLeft}>
            {COPY.back}
          </Button>
        </div>
        <span className="heading-2-semi-bold text-center text-base">{COPY.title}</span>
        <div aria-hidden className="min-w-0" />
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-16 px-4">
        <p className="body-2 text-muted">{COPY.warning}</p>

        <section className="flex w-full flex-col gap-16">
          <LottieSelect
            label={COPY.deviceModel}
            items={modelItems}
            value={modelId}
            onValueChange={onSelectModel}
            testId="lottie-debugger-model-select"
          />
          <LottieSelect
            label={COPY.animation}
            items={animationItems}
            value={animationKey}
            onValueChange={onSelectAnimationKey}
            testId="lottie-debugger-animation-select"
          />
        </section>

        <p className="body-2-semi-bold text-base" data-testid="lottie-debugger-summary">
          {summary}
        </p>

        <section className="flex w-full flex-row gap-16 rounded-lg bg-muted p-16">
          <AnimationPreview
            title={COPY.light}
            animation={lightAnimation}
            surfaceClassName="bg-white"
            testId="lottie-debugger-light"
          />
          <AnimationPreview
            title={COPY.dark}
            animation={darkAnimation}
            surfaceClassName="bg-black"
            testId="lottie-debugger-dark"
          />
        </section>
      </main>
    </div>
  );
}

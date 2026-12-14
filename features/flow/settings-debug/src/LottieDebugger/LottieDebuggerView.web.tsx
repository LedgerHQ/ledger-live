import React from "react";
import { LottieSelect } from "./LottieSelect";
import type { LottieDebuggerViewProps, LottieTheme } from "./LottieDebugger.types";

const PREVIEW_SURFACE: Record<LottieTheme, string> = { light: "bg-white", dark: "bg-black" };

export function LottieDebuggerView<Animation>({
  warning,
  modelSelect,
  animationSelect,
  summary,
  previews,
  AnimationPlayer,
  testID,
}: LottieDebuggerViewProps<Animation>) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-16 px-4" data-testid={testID}>
      <p className="body-2 text-muted">{warning}</p>

      <section className="flex w-full flex-col gap-16">
        <LottieSelect {...modelSelect} />
        <LottieSelect {...animationSelect} />
      </section>

      <p className="body-2-semi-bold text-base" data-testid={`${testID}-summary`}>
        {summary}
      </p>

      <section className="flex w-full flex-row gap-16 rounded-lg bg-muted p-16">
        {previews.map(({ theme, title, animation, testID: previewTestID }) => (
          <section key={theme} className="flex min-w-0 flex-1 flex-col gap-8">
            <span className="body-2 text-muted">{title}</span>
            <div
              className={`flex items-center justify-center rounded-lg ${PREVIEW_SURFACE[theme]}`}
              data-testid={previewTestID}
            >
              <AnimationPlayer animation={animation} />
            </div>
          </section>
        ))}
      </section>
    </main>
  );
}

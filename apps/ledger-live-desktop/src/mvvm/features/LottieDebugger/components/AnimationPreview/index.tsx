import React from "react";
import Animation from "~/renderer/animations";
import type { AnimationSource } from "~/renderer/animations";

type AnimationPreviewProps = Readonly<{
  title: string;
  animation: AnimationSource | null;
  surfaceClassName: string;
  testId: string;
}>;

export function AnimationPreview({
  title,
  animation,
  surfaceClassName,
  testId,
}: AnimationPreviewProps) {
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-8">
      <span className="body-2 text-muted">{title}</span>
      <div
        className={`flex items-center justify-center rounded-lg ${surfaceClassName}`}
        data-testid={testId}
      >
        <Animation animation={animation} />
      </div>
    </section>
  );
}

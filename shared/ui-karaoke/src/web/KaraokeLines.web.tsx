import React, { useLayoutEffect, useRef, useState } from "react";
import { karaokeLineTestId } from "../karaokeTestIds";
import { KARAOKE_COLUMN_MOVE, KARAOKE_PHRASE_ENTER } from "./karaokeMotion";

type KaraokeLinesProps = Readonly<{
  phrases: readonly string[];
  activeIndex: number;
}>;

export function KaraokeLines({ phrases, activeIndex }: KaraokeLinesProps) {
  const columnRef = useRef<HTMLDivElement>(null);
  const columnHeight = useElementHeight(columnRef);

  return (
    <div className="pointer-events-none absolute inset-0">
      <div
        ref={columnRef}
        aria-live="polite"
        className={`absolute inset-x-16 top-1/2 mx-auto flex max-w-400 flex-col items-center gap-40 text-center ${KARAOKE_COLUMN_MOVE}`}
        style={{ transform: `translateY(${-columnHeight / 2}px)` }}
      >
        {phrases.slice(0, activeIndex + 1).map((phrase, index) => (
          <div
            key={`${index}-${phrase}`}
            data-testid={karaokeLineTestId(index)}
            className={`${KARAOKE_PHRASE_ENTER} origin-bottom starting:opacity-0 motion-safe:starting:translate-y-16 motion-safe:starting:scale-97`}
          >
            <p
              aria-current={index === activeIndex ? "step" : undefined}
              className={`heading-3 ${index === activeIndex ? "text-base" : "text-muted"}`}
            >
              {phrase}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function useElementHeight(ref: React.RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setHeight(element.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return height;
}

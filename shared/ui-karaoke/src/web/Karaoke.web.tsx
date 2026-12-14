import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { DESKTOP_GLOW_PARAMS, Glow } from "@shared/ui-glow/web";
import { KaraokeLines } from "./KaraokeLines";
import { KARAOKE_ACTION_ENTER, KARAOKE_EASE, KARAOKE_HINT_LEAVE } from "./karaokeMotion";
import {
  autoAdvanceDelayOf,
  FIRST_KARAOKE_STEP,
  glowOfScene,
  nextKaraokeStep,
  shownIndexOf,
  toKaraokeScene,
  type KaraokeScene,
  type KaraokeStep,
} from "./karaokeScene";
import type { KaraokeFinalProps, KaraokeRootProps } from "../Karaoke.types";
import { karaokeTestIds } from "../karaokeTestIds";

const BOTTOM_GLOW_START_MS = 700;

type KaraokeState = Readonly<{
  phrases: readonly string[];
  scene: KaraokeScene;
  tapLabel: string;
  action: ReactNode;
  isAdvanceFocusedRef: RefObject<boolean>;
  advance: () => void;
}>;

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isFocusLost() {
  return document.activeElement === null || document.activeElement === document.body;
}

const KaraokeContext = createContext<KaraokeState | null>(null);

function useKaraoke(): KaraokeState {
  const karaoke = useContext(KaraokeContext);
  if (!karaoke) throw new Error("Karaoke parts must be inside Karaoke.Root");
  return karaoke;
}

function Root({
  phrases,
  tapLabel,
  action,
  onAdvance,
  autoAdvanceMs,
  testID,
  children,
}: KaraokeRootProps) {
  const [step, setStep] = useState<KaraokeStep>(FIRST_KARAOKE_STEP);
  const hasAction = action !== undefined && action !== null && action !== false;
  const scene = useMemo(
    () => toKaraokeScene(step, phrases.length, hasAction),
    [step, phrases.length, hasAction],
  );

  const advanceFrom = useCallback(
    (from: KaraokeStep) => {
      const next = nextKaraokeStep(from, phrases.length);
      setStep(next);
      onAdvance?.(shownIndexOf(next, phrases.length));
    },
    [phrases.length, onAdvance],
  );
  const advanceOnTimer = useEffectEvent(advanceFrom);
  const advance = useCallback(() => advanceFrom(step), [advanceFrom, step]);

  const waitMs =
    scene.kind === "phrase" ? autoAdvanceDelayOf(autoAdvanceMs, scene.index) : undefined;
  useEffect(() => {
    if (waitMs === undefined || scene.kind !== "phrase") return;
    const timer = setTimeout(() => advanceOnTimer(scene), waitMs);
    return () => clearTimeout(timer);
  }, [waitMs, scene]);

  const isLeavingTop = scene.kind === "waitingForAction" || scene.kind === "final";
  const [isBottomGlowDue, setIsBottomGlowDue] = useState(false);
  useEffect(() => {
    if (!isLeavingTop) return;
    const timer = setTimeout(() => setIsBottomGlowDue(true), BOTTOM_GLOW_START_MS);
    return () => clearTimeout(timer);
  }, [isLeavingTop]);
  const glow = glowOfScene(scene, isBottomGlowDue);

  const isAdvanceFocusedRef = useRef(false);
  useEffect(() => {
    const rememberFocus = (event: FocusEvent) => {
      isAdvanceFocusedRef.current =
        event.target instanceof Element &&
        event.target.matches(`[data-testid="${karaokeTestIds.advance}"]`);
    };
    document.addEventListener("focusin", rememberFocus);
    return () => document.removeEventListener("focusin", rememberFocus);
  }, []);

  const karaoke = useMemo<KaraokeState>(
    () => ({ phrases, scene, tapLabel, action, isAdvanceFocusedRef, advance }),
    [phrases, scene, tapLabel, action, advance],
  );

  return (
    <KaraokeContext.Provider value={karaoke}>
      <div className="relative isolate size-full overflow-hidden bg-canvas" data-testid={testID}>
        <div className="pointer-events-none absolute inset-0 -z-10">
          <Glow
            testID={karaokeTestIds.glow}
            {...glow}
            canvasColor="var(--background-canvas)"
            params={DESKTOP_GLOW_PARAMS}
          />
        </div>
        {children}
      </div>
    </KaraokeContext.Provider>
  );
}

function useFocusHandoff(isAdvanceFocusedRef: RefObject<boolean>) {
  return useCallback(
    (wrapper: HTMLDivElement | null) => {
      if (!wrapper || !isAdvanceFocusedRef.current || !isFocusLost()) return;
      isAdvanceFocusedRef.current = false;
      wrapper.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    },
    [isAdvanceFocusedRef],
  );
}

function Sequence() {
  const { phrases, scene, tapLabel, action, isAdvanceFocusedRef, advance } = useKaraoke();
  const takeFocusFromAdvance = useFocusHandoff(isAdvanceFocusedRef);

  if (scene.kind === "final") return null;
  const isWaitingForAction = scene.kind === "waitingForAction";

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col">
      {isWaitingForAction ? null : (
        <button
          type="button"
          aria-label={tapLabel}
          data-testid={karaokeTestIds.advance}
          className="pointer-events-auto absolute inset-0 cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
          onClick={advance}
        />
      )}
      <KaraokeLines phrases={phrases} activeIndex={scene.index} />
      <div className="mx-auto mt-auto mb-24 grid h-56 w-full max-w-md place-items-center px-16">
        <p
          aria-hidden={isWaitingForAction}
          className={`body-2 text-muted [grid-area:1/1] ${KARAOKE_HINT_LEAVE} ${isWaitingForAction ? "opacity-0" : ""}`}
        >
          {tapLabel}
        </p>
        {isWaitingForAction ? (
          <div
            ref={takeFocusFromAdvance}
            className={`pointer-events-auto w-full [grid-area:1/1] ${KARAOKE_ACTION_ENTER} starting:opacity-0 motion-safe:starting:translate-y-8`}
          >
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Final({ children }: KaraokeFinalProps) {
  const { scene, isAdvanceFocusedRef } = useKaraoke();
  const takeFocusFromAdvance = useFocusHandoff(isAdvanceFocusedRef);
  if (scene.kind !== "final") return null;

  return (
    <div
      ref={takeFocusFromAdvance}
      className={`absolute inset-0 transition-opacity duration-600 ${KARAOKE_EASE} starting:opacity-0`}
    >
      {children}
    </div>
  );
}

export const Karaoke = { Root, Sequence, Final };

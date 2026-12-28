import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  reportsSetupDone,
  SeedPath,
  type DeviceOnboardingContext,
  type FirmwareCheck,
} from "@features/platform-device-onboarding";
import {
  karaokes,
  onboardingPages,
  setupPage,
  setupSuccessPages,
  toFirmwareUpdateAvailability,
  trackKaraokePage,
  trackOnboardingPage,
  trackUnseededSetupFinished,
  trackUnseededStarted,
  unseededProps,
  type FirmwareUpdateAvailability,
  type FunnelProps,
  type OnboardingPage,
  type TrackingProps,
  type UnseededStatus,
} from "@features/platform-device-onboarding-analytics";
import { UNSEEDED_INTRO_PHRASE_COUNT } from "../copy/unseededIntroPhrases";
import { checksPage } from "../logic/checksPage";

type Input = Readonly<{
  /** The state the screen shows, so a held screen (device locked or off) sends no page again. */
  machineState: string | null;
  machineContext: DeviceOnboardingContext | null;
  /** False while another screen (the Recover Live App) is in front: its pages wait until then. */
  focused: boolean;
  /** The run's actor: a new actor is a new run, so a second device starts the funnel over. */
  actorRef: Readonly<{ current: unknown }>;
  /** Set by a host whose global `platform` is not the plan's: the unseeded funnel sends this one. */
  platform?: string;
  /** Desktop decides the unseeded offer outside the machine. */
  ledgerSyncEligible?: boolean;
}>;

export type UnseededFunnel = Readonly<{ props: FunnelProps; status: UnseededStatus }>;

/** Sent by the checks error drawers, not from the machine state. */
const pagesSentElsewhere = new Set<OnboardingPage>([
  onboardingPages.genuineCheckRefused,
  onboardingPages.genuineCheckError,
]);

type ShownPage = Readonly<{ page: OnboardingPage; extraProps?: TrackingProps }>;

function checksResultPage(
  machineState: string,
  context: DeviceOnboardingContext,
  status: UnseededStatus,
): ShownPage | null {
  const page = checksPage(
    machineState,
    context.checksPaused,
    context.lastGenuineFailure?.kind ?? null,
  );
  const availability = { firmware_update_availability: status.firmwareUpdateAvailability };
  // The update sheets send the OS update pages: the screen behind them is the genuine success.
  if (page === onboardingPages.osUpdateRequired) {
    return { page: onboardingPages.genuineCheckSuccess, extraProps: availability };
  }
  if (page === onboardingPages.checksSuccess) {
    const upToDate = context.firmware?.kind === "upToDate";
    return {
      page: upToDate ? onboardingPages.checksSuccess : onboardingPages.genuineCheckSuccess,
      extraProps: availability,
    };
  }
  return page ? { page } : null;
}

/** The OS update an unseeded Nano held back until setup: its sheets and drawers send their own pages. */
const postSetupFirmwareCheck = "postSetupFirmware.firmwareCheck";

export function unseededShownPage(
  machineState: string,
  context: DeviceOnboardingContext,
  status: UnseededStatus,
): ShownPage | null {
  if (machineState.startsWith("checks.")) return checksResultPage(machineState, context, status);
  if (machineState === postSetupFirmwareCheck) return { page: onboardingPages.checkOsVersion };
  const page = setupPage(machineState);
  return page ? { page } : null;
}

/** The legacy flow, the bootloader and a quit while reading leave before the funnel starts. */
function isFunnelState(machineState: string): boolean {
  return (
    machineState === "awaitingStart" ||
    machineState.startsWith("checks.") ||
    machineState.startsWith("deviceSetup.")
  );
}

/**
 * A setup exit, or a device that reports its setup done: after a session change the deferred
 * update goes back to the checks. Not `isOnboarded`, which a Recovery Key backup already reports.
 */
function setupFinished(machineState: string, context: DeviceOnboardingContext): boolean {
  return (
    machineState === "setupExit" ||
    machineState === "done" ||
    machineState.startsWith("postSetupFirmware.") ||
    reportsSetupDone(context.lastDeviceState, context.recoveryKeyBackupOpen)
  );
}

const availabilityRank = { unknown: 0, no: 1, yes: 2 } as const;

/** The machine forgets its firmware check after an update and on each new session. */
function useKnownFirmwareAvailability(
  firmwareKind: FirmwareCheck["kind"] | null,
  actor: unknown,
): FirmwareUpdateAvailability {
  const seen = toFirmwareUpdateAvailability(firmwareKind, false);
  const [tracked, setTracked] = useState<{ actor: unknown; known: FirmwareUpdateAvailability }>({
    actor,
    known: seen,
  });
  const isNewRun = Boolean(actor) && actor !== tracked.actor;
  const base = isNewRun ? seen : tracked.known;
  const best = availabilityRank[seen] > availabilityRank[base] ? seen : base;
  const nextActor = actor || tracked.actor;
  if (best !== tracked.known || nextActor !== tracked.actor) {
    setTracked({ actor: nextActor, known: best });
  }
  return best;
}

/** The device restarted its setup: the abandoned attempt must not decide the new one's pages. */
function isSetupForgotten(context: DeviceOnboardingContext): boolean {
  return context.seedPath === null && context.currentSetupStep === null;
}

function isRecoveryKeyAfterNewSeed(machineState: string, context: DeviceOnboardingContext) {
  return machineState === "deviceSetup.backupRecoveryKey" && context.seedPath === SeedPath.NewSeed;
}

/** Rebuilt only when a field it reads changes, so the props keep their identity between polls. */
export function useUnseededFunnel(
  context: DeviceOnboardingContext | null,
  actor: unknown = null,
  platform?: string,
  ledgerSyncEligible = context?.offerSync === true,
): UnseededFunnel | null {
  const unseeded = context?.onboardedOnEntry === false;
  const deviceModelId = context?.deviceModelId ?? null;
  const seedPath = context?.seedPath ?? null;
  const firmwareVersion = context?.firmwareVersion ?? null;
  const firmwareVersionOnEntry = context?.firmwareVersionOnEntry ?? null;
  const firmwareUpdateAvailability = useKnownFirmwareAvailability(
    context?.firmware?.kind ?? null,
    actor,
  );

  return useMemo(() => {
    if (!unseeded || !deviceModelId) return null;
    return {
      props: unseededProps(deviceModelId, seedPath, {
        firmwareVersionOnEntry,
        firmwareVersion,
        platform,
      }),
      status: { ledgerSyncEligible, firmwareUpdateAvailability },
    };
  }, [
    unseeded,
    deviceModelId,
    seedPath,
    firmwareVersionOnEntry,
    firmwareVersion,
    ledgerSyncEligible,
    firmwareUpdateAvailability,
    platform,
  ]);
}

function trackShownPage(
  shown: ReturnType<typeof unseededShownPage>,
  lastPage: { current: OnboardingPage | null },
  props: FunnelProps,
): void {
  if (!shown || shown.page === lastPage.current) return;
  lastPage.current = shown.page;
  if (!pagesSentElsewhere.has(shown.page)) {
    trackOnboardingPage(shown.page, props, shown.extraProps);
  }
}

/**
 * Sends the pages and milestones of the unseeded funnel, from the machine state it shows.
 * Returns null unless the device was not seeded on entry.
 */
export function useUnseededFunnelTracking({
  machineState,
  machineContext,
  focused,
  actorRef,
  platform,
  ledgerSyncEligible,
}: Input): UnseededFunnel | null {
  const actor = actorRef?.current ?? null;
  const funnel = useUnseededFunnel(machineContext, actor, platform, ledgerSyncEligible);
  const started = useRef(false);
  const finished = useRef(false);
  const lastPage = useRef<OnboardingPage | null>(null);
  const sentOnce = useRef(new Set<OnboardingPage>());
  // Kept apart from `sentOnce`: a setup restart clears that set, but the intro is sent once per run.
  const introSent = useRef(false);
  const runActor = useRef<unknown>(undefined);

  // Runs before the passive effects, so `onboarding_started` goes before the karaoke page.
  useLayoutEffect(() => {
    if (actor && actor !== runActor.current) {
      runActor.current = actor;
      started.current = false;
      finished.current = false;
      introSent.current = false;
      lastPage.current = null;
      sentOnce.current.clear();
    }
    if (!funnel || !machineState || !machineContext) return;
    const { props, status } = funnel;
    const sendOnce = (page: OnboardingPage) => {
      if (sentOnce.current.has(page)) return;
      sentOnce.current.add(page);
      trackOnboardingPage(page, props);
    };

    if (isSetupForgotten(machineContext) && !finished.current) sentOnce.current.clear();

    if (!started.current && isFunnelState(machineState)) {
      started.current = true;
      trackUnseededStarted(props, status);
    }

    // The intro is held on `awaitingStart`. A device that drops during it sends it once per run.
    if (focused && machineState === "awaitingStart" && !introSent.current) {
      introSent.current = true;
      trackKaraokePage(karaokes.intro, props, UNSEEDED_INTRO_PHRASE_COUNT);
    }

    if (isRecoveryKeyAfterNewSeed(machineState, machineContext)) {
      sendOnce(onboardingPages.newSeedSuccess);
    }

    // The setup outcome goes before the page of the step that follows it.
    if (started.current && !finished.current && setupFinished(machineState, machineContext)) {
      finished.current = true;
      setupSuccessPages(
        machineContext.seedPath,
        machineContext.lastDeviceState?.recoveryKeyStatus ?? null,
      ).forEach(sendOnce);
      trackUnseededSetupFinished(props, status);
    }

    if (focused) {
      trackShownPage(unseededShownPage(machineState, machineContext, status), lastPage, props);
    }
  }, [funnel, machineState, machineContext, focused, actor]);

  return funnel;
}

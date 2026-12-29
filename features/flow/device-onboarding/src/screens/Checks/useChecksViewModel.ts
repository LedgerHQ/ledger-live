import {
  useChecksDrawers,
  type ChecksDrawerProps,
} from "../../components/ChecksDrawers/useChecksDrawers";
import { useChecksCopy } from "../../copy/useChecksCopy";
import type { ChecksScreenState } from "../../types";
import { checksTestIds } from "../../testIds";
import type { ChecksScreenProps, ChecksViewProps } from "./types";

type ChecksLayout = Exclude<ChecksScreenState, "awaitingAllow">;

type LayoutProps = Omit<
  ChecksViewProps,
  keyof ChecksDrawerProps | "onQuit" | "closeLabel" | "hasExperimentalHeader" | "screenTracking"
>;

function checksLayout(state: ChecksScreenState, hasUpdate: boolean): ChecksLayout {
  if (state === "awaitingAllow") return "checking";
  if (state === "updating" && !hasUpdate) return "checking";
  return state;
}

type Copy = ReturnType<typeof useChecksCopy>;

function checksLayouts(
  copy: Copy,
  firmwareUpToDate: boolean,
  onContinue: ChecksScreenProps["onContinue"],
  onStart: () => void,
  onInstall: () => void,
  onSkip: () => void,
): Record<ChecksLayout, LayoutProps> {
  return {
    synchronizing: { illustration: "loading", ...copy.synchronizing },
    idle: {
      illustration: "scan",
      title: copy.idle.title,
      description: copy.idle.description,
      primaryLabel: copy.idle.primaryLabel,
      primaryTestID: checksTestIds.start,
      onPrimary: onStart,
    },
    checking: {
      illustration: "scan",
      title: copy.checking.title,
      description: copy.checking.description,
      primaryLabel: copy.checking.primaryLabel,
      primaryLoading: true,
    },
    updating: {
      illustration: "scan",
      title: copy.updating.title,
      description: copy.updating.description,
      primaryLabel: copy.updating.primaryLabel,
      primaryTestID: checksTestIds.installUpdate,
      onPrimary: onInstall,
      secondary: {
        label: copy.updating.skipLabel,
        testID: checksTestIds.skipUpdate,
        onPress: onSkip,
      },
    },
    succeeded: {
      illustration: "success",
      title: firmwareUpToDate ? copy.succeeded.upToDateTitle : copy.succeeded.genuineTitle,
      primaryLabel: copy.succeeded.primaryLabel,
      primaryTestID: checksTestIds.continue,
      ...(onContinue ? { onPrimary: onContinue } : { primaryLoading: true }),
    },
  };
}

export function useChecksViewModel({
  device,
  state,
  error,
  update,
  firmwareUpToDate,
  onStart,
  onRetry,
  onSkipFirmwareCheck,
  onCloseSheet,
  onContinue,
  onQuit,
  onCloseScreen,
  onAcceptUpdate,
  onDeclineUpdate,
  onContinueWithoutUpdate = onDeclineUpdate,
  onRequestUpdate,
  onInstallUpdate,
  onUpdateSheetClosed,
  screensFor,
  funnelProps,
  suspendSheets = false,
  updateAfterSetup = false,
  hasExperimentalHeader = false,
  onOpenExperimentalSettings,
}: ChecksScreenProps): ChecksViewProps {
  const copy = useChecksCopy();
  const quit = () => onQuit?.();
  const closeAndQuit = () => {
    onCloseScreen?.();
    quit();
  };
  const { headerQuitHidden, reopenFirmwareOffer, requestUpdate, updateStep, ...drawers } =
    useChecksDrawers({
      device,
      state,
      error,
      update,
      onRetry,
      onCloseSheet,
      onErrorCancel: quit,
      onSkipFirmwareCheck,
      onAcceptUpdate,
      onContinueWithoutUpdate,
      onAllowDismiss: closeAndQuit,
      onNotGenuineClose: quit,
      onOpenExperimentalSettings,
      onRequestUpdate,
      onUpdateSheetClosed,
      funnelProps,
      suspendSheets,
      updateAfterSetup,
    });
  const installUpdate = () => {
    onInstallUpdate?.();
    if (drawers.firmwareUpdate.isOpen) requestUpdate();
    else reopenFirmwareOffer();
  };
  const layout = checksLayout(state, update !== null);

  return {
    ...checksLayouts(copy, firmwareUpToDate, onContinue, onStart, installUpdate, onDeclineUpdate)[
      layout
    ],
    closeLabel: copy.closeLabel,
    hasExperimentalHeader,
    screenTracking: screensFor?.(updateStep) ?? [],
    onQuit: !onQuit || (headerQuitHidden && !suspendSheets) ? undefined : closeAndQuit,
    ...drawers,
  };
}

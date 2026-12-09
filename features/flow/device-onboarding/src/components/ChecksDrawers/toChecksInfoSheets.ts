import type { ChecksDrawerTestIds, ChecksDrawersCopy, ChecksInfoSheet } from "./types";
import type { ErrorDrawerProps, NotGenuineDrawerProps } from "./useChecksDrawers";

type SheetContent = Pick<
  ChecksInfoSheet,
  "testID" | "preset" | "title" | "description" | "primaryCta" | "secondaryCta"
>;

function errorSheetContent(
  errorDrawer: ErrorDrawerProps,
  copy: ChecksDrawersCopy,
  testIds: ChecksDrawerTestIds,
): SheetContent {
  switch (errorDrawer.kind) {
    case "declined":
      return {
        testID: testIds.declinedSheet,
        preset: "info",
        title: copy.declinedTitle,
        primaryCta: { label: copy.close, onPress: errorDrawer.onCancel },
        secondaryCta: { label: copy.retry, onPress: errorDrawer.onRetry },
      };
    case "network":
      return {
        testID: testIds.networkSheet,
        preset: "error",
        title: copy.networkTitle,
        description: copy.networkDescription,
        primaryCta: { label: copy.contactSupport, onPress: errorDrawer.onContactSupport },
        secondaryCta: { label: copy.close, onPress: errorDrawer.onCancel },
      };
    case "unknown":
      return {
        testID: testIds.unknownSheet,
        preset: "error",
        title: copy.unknownTitle,
        description: copy.unknownDescription,
        primaryCta: { label: copy.retryCta, onPress: errorDrawer.onRetry },
        secondaryCta: errorDrawer.onSkip
          ? { label: copy.skipUpdate, onPress: errorDrawer.onSkip }
          : { label: copy.cancelSetup, onPress: errorDrawer.onCancel },
      };
    case "provider":
      return {
        testID: testIds.providerSheet,
        preset: "error",
        title: copy.providerTitle,
        description: copy.providerDescription,
        primaryCta: { label: copy.goToSettings, onPress: errorDrawer.onGoToSettings },
        secondaryCta: { label: copy.cancelSetup, onPress: errorDrawer.onCancel },
      };
  }
}

export function toErrorSheet(
  errorDrawer: ErrorDrawerProps,
  copy: ChecksDrawersCopy,
  testIds: ChecksDrawerTestIds,
): ChecksInfoSheet {
  return {
    ...errorDrawer.tracking,
    ...errorSheetContent(errorDrawer, copy, testIds),
    isOpen: errorDrawer.isOpen,
    onDismiss: errorDrawer.onClose,
  };
}

export function toNotGenuineSheet(
  notGenuineDrawer: NotGenuineDrawerProps,
  copy: ChecksDrawersCopy,
  testIds: ChecksDrawerTestIds,
): ChecksInfoSheet {
  return {
    ...notGenuineDrawer.tracking,
    testID: testIds.notGenuineSheet,
    preset: "info",
    title: copy.notGenuineTitle,
    description: copy.notGenuineDescription,
    primaryCta: { label: copy.notGenuineSupport, onPress: notGenuineDrawer.onContactSupport },
    isOpen: notGenuineDrawer.isOpen,
    onDismiss: notGenuineDrawer.onClose,
    onHeaderClosePressed: notGenuineDrawer.onClosePressed,
    showCloseButton: true,
  };
}

import { checksTestIds } from "../../testIds";
import { toErrorSheet, toNotGenuineSheet } from "./toChecksInfoSheets";
import type { ChecksDrawersCopy } from "./types";
import type { ErrorDrawerProps, NotGenuineDrawerProps } from "./useChecksDrawers";

const copy = new Proxy({} as ChecksDrawersCopy, {
  get: (_target, name) => `copy:${String(name)}`,
});

const tracking = { trackName: "page", trackCategory: "category" };

function errorDrawer(overrides: Partial<ErrorDrawerProps> = {}): ErrorDrawerProps {
  return {
    tracking,
    isOpen: true,
    kind: "declined",
    productName: "Ledger Stax",
    onRetry: jest.fn(),
    onCancel: jest.fn(),
    onClose: jest.fn(),
    onContactSupport: jest.fn(),
    onGoToSettings: jest.fn(),
    ...overrides,
  };
}

describe("toErrorSheet", () => {
  it("should offer to close or retry a declined check", () => {
    const drawer = errorDrawer({ kind: "declined" });

    const sheet = toErrorSheet(drawer, copy, checksTestIds);

    expect(sheet).toMatchObject({
      testID: checksTestIds.declinedSheet,
      preset: "info",
      title: "copy:declinedTitle",
      primaryCta: { label: "copy:close", onPress: drawer.onCancel },
      secondaryCta: { label: "copy:retry", onPress: drawer.onRetry },
      onDismiss: drawer.onClose,
      ...tracking,
    });
    expect(sheet.description).toBeUndefined();
  });

  it("should send a network error to support without a retry", () => {
    const drawer = errorDrawer({ kind: "network" });

    const sheet = toErrorSheet(drawer, copy, checksTestIds);

    expect(sheet).toMatchObject({
      testID: checksTestIds.networkSheet,
      preset: "error",
      primaryCta: { label: "copy:contactSupport", onPress: drawer.onContactSupport },
      secondaryCta: { label: "copy:close", onPress: drawer.onCancel },
    });
  });

  it("should cancel the setup after an unknown error", () => {
    const drawer = errorDrawer({ kind: "unknown" });

    const sheet = toErrorSheet(drawer, copy, checksTestIds);

    expect(sheet.primaryCta).toEqual({ label: "copy:retryCta", onPress: drawer.onRetry });
    expect(sheet.secondaryCta).toEqual({ label: "copy:cancelSetup", onPress: drawer.onCancel });
  });

  it("should skip rather than cancel when the failed firmware check may be skipped", () => {
    const onSkip = jest.fn();

    const sheet = toErrorSheet(errorDrawer({ kind: "unknown", onSkip }), copy, checksTestIds);

    expect(sheet.secondaryCta).toEqual({ label: "copy:skipUpdate", onPress: onSkip });
  });

  it("should send a provider error to the settings", () => {
    const drawer = errorDrawer({ kind: "provider" });

    const sheet = toErrorSheet(drawer, copy, checksTestIds);

    expect(sheet).toMatchObject({
      testID: checksTestIds.providerSheet,
      primaryCta: { label: "copy:goToSettings", onPress: drawer.onGoToSettings },
      secondaryCta: { label: "copy:cancelSetup", onPress: drawer.onCancel },
    });
  });

  it("should stay closed while the drawer is closed", () => {
    expect(toErrorSheet(errorDrawer({ isOpen: false }), copy, checksTestIds).isOpen).toBe(false);
  });
});

describe("toNotGenuineSheet", () => {
  it("should point the user to support and let them close the sheet from the header", () => {
    const drawer: NotGenuineDrawerProps = {
      tracking,
      isOpen: true,
      productName: "Ledger Stax",
      onClose: jest.fn(),
      onClosePressed: jest.fn(),
      onContactSupport: jest.fn(),
    };

    const sheet = toNotGenuineSheet(drawer, copy, checksTestIds);

    expect(sheet).toMatchObject({
      testID: checksTestIds.notGenuineSheet,
      preset: "info",
      title: "copy:notGenuineTitle",
      description: "copy:notGenuineDescription",
      primaryCta: { label: "copy:notGenuineSupport", onPress: drawer.onContactSupport },
      onDismiss: drawer.onClose,
      onHeaderClosePressed: drawer.onClosePressed,
      showCloseButton: true,
      ...tracking,
    });
    expect(sheet.secondaryCta).toBeUndefined();
  });
});

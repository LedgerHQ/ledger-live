import { SETTINGS_TRACKING_PAGES } from "@features/flow-settings";
import type { HelpPort } from "../ports";
import type { HelpConfirmedItemId, HelpItemId, SharedHelpItemId } from "./helpItems";

export type HelpTrackingEvent = Readonly<{
  event: string;
  properties?: Readonly<Record<string, string>>;
}>;

export type HelpScreen = Readonly<{ category: string; name: string }>;

/**
 * Which events the page sends: the legacy desktop ones, the legacy My Wallet Help ones (mobile,
 * `newSettings` off), or the Settings tracking plan (mobile, `newSettings` on).
 */
export type HelpTrackingScheme = "desktop" | "myWallet" | "trackingPlan";

export function getHelpTrackingScheme(port: HelpPort): HelpTrackingScheme {
  if (port.platform === "desktop") return "desktop";
  return port.usesTrackingPlan ? "trackingPlan" : "myWallet";
}

/** The events of the legacy desktop Help buttons. */
const DESKTOP_ITEM_EVENTS: Readonly<Partial<Record<HelpItemId, string>>> = {
  clearCache: "ClearCacheIntent",
  viewUserData: "View user data",
  resetApp: "HardResetIntent",
  launchOnboarding: "Launch Onboarding from Settings",
};

/** The `button` of the `button_clicked` events of My Wallet Help. */
const MY_WALLET_ITEM_BUTTONS: Readonly<Record<SharedHelpItemId, string>> = {
  support: "LedgerSupport",
  academy: "LedgerAcademy",
  saveLogs: "SaveLogs",
  status: "LedgerStatus",
  clearCache: "ClearCache",
};

const MY_WALLET_TRACKING_PAGE = "Help";

/** The `button` values of the tracking plan. */
const TRACKING_PLAN_ITEM_BUTTONS: Readonly<Partial<Record<HelpItemId, string>>> = {
  support: "ledger support",
  academy: "ledger academy",
  saveLogs: "save logs",
  status: "ledger status",
  clearCache: "clear cache",
  viewUserData: "view user data",
  resetApp: "reset ledger wallet",
};

const isMyWalletItem = (id: HelpItemId): id is SharedHelpItemId => id in MY_WALLET_ITEM_BUTTONS;

/** The event sent when a row is pressed, or `null` when the row sends none. */
export function getHelpItemEvent(
  id: HelpItemId,
  scheme: HelpTrackingScheme,
): HelpTrackingEvent | null {
  switch (scheme) {
    case "trackingPlan": {
      const button = TRACKING_PLAN_ITEM_BUTTONS[id];
      return button
        ? { event: "button_clicked", properties: { button, page: SETTINGS_TRACKING_PAGES.help } }
        : null;
    }
    case "myWallet":
      return isMyWalletItem(id)
        ? {
            event: "button_clicked",
            properties: { button: MY_WALLET_ITEM_BUTTONS[id], page: MY_WALLET_TRACKING_PAGE },
          }
        : null;
    case "desktop": {
      const event = DESKTOP_ITEM_EVENTS[id];
      return event ? { event } : null;
    }
  }
}

export const HELP_SCREENS: Readonly<Record<HelpTrackingScheme, HelpScreen>> = {
  desktop: { category: "Settings", name: "Help" },
  myWallet: { category: "My Wallet", name: "Help" },
  trackingPlan: { category: "Settings", name: "Help" },
};

const CONFIRMATION_SCREENS: Readonly<
  Partial<Record<HelpTrackingScheme, Readonly<Record<HelpConfirmedItemId, string>>>>
> = {
  desktop: { clearCache: "CleanCache", resetApp: "HardReset" },
  trackingPlan: { clearCache: "Clear Cache", resetApp: "Reset Ledger Wallet" },
};

/** The `Modal` screen tracked while a confirmation is open. My Wallet Help tracks none. */
export function getHelpConfirmationScreen(
  id: HelpConfirmedItemId,
  scheme: HelpTrackingScheme,
): string | null {
  return CONFIRMATION_SCREENS[scheme]?.[id] ?? null;
}

export type HelpConfirmationChoice = "confirm" | "cancel";

const TRACKING_PLAN_CONFIRMATIONS: Readonly<
  Record<
    HelpConfirmedItemId,
    Readonly<{ page: string; buttons: Readonly<Record<HelpConfirmationChoice, string>> }>
  >
> = {
  clearCache: {
    page: SETTINGS_TRACKING_PAGES.clearCacheModal,
    buttons: { confirm: "confirm clear cache", cancel: "cancel clear cache" },
  },
  resetApp: {
    page: SETTINGS_TRACKING_PAGES.resetModal,
    buttons: { confirm: "confirm reset", cancel: "cancel reset" },
  },
};

/** The event of a confirmation's confirm or cancel, sent by the tracking plan only. */
export function getHelpConfirmationEvent(
  id: HelpConfirmedItemId,
  choice: HelpConfirmationChoice,
  scheme: HelpTrackingScheme,
): HelpTrackingEvent | null {
  if (scheme !== "trackingPlan") return null;
  const { page, buttons } = TRACKING_PLAN_CONFIRMATIONS[id];
  return { event: "button_clicked", properties: { button: buttons[choice], page } };
}

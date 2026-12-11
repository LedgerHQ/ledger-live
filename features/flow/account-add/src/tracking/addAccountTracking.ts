import { track, trackPage } from "@shared/analytics";
import type { AddAccountDevice } from "../logic/addAccountOperation";
import type { AddAccountTrackingNames } from "./trackingNames.types";
import { TRACKING_NAMES } from "./trackingNames";

export const NEW_ADD_ACCOUNT_FLOW = "new";

export type CannotAddReason = "NO_ASSOCIATED_ACCOUNTS" | "ALREADY_EMPTY_ACCOUNT";

export type ScanButton = keyof AddAccountTrackingNames["buttons"];

export type AddAccountTracking = Readonly<{
  scanning: () => void;
  found: () => void;
  cannotAdd: (reason: CannotAddReason) => void;
  button: (button: ScanButton) => void;
  rejectedOnDevice: (device?: AddAccountDevice) => void;
}>;

export function createAddAccountTracking(
  source: string,
  names: AddAccountTrackingNames = TRACKING_NAMES,
): AddAccountTracking {
  const common = { flow: names.flow, addAccountFlow: NEW_ADD_ACCOUNT_FLOW };
  let currentPage: string | undefined;
  const page = (category: string, props?: Record<string, string>) => {
    currentPage = category;
    void trackPage(
      { category, props: { ...common, source, ...props } },
      { updateRoutes: true, refreshSource: true },
    );
  };
  const buttonPage = (button: ScanButton) =>
    button === "back" || button === "rescan"
      ? (currentPage ?? names.scanButtonPage)
      : names.scanButtonPage;

  return {
    scanning: () => page(names.scanningPage),
    found: () => page(names.foundPage),
    cannotAdd: reason => page(names.cannotAddPage, { reason }),
    button: button =>
      void track("button_clicked", {
        ...common,
        button: names.buttons[button],
        page: buttonPage(button),
      }),
    rejectedOnDevice: device =>
      void track("add_account_rejected_on_device", {
        ...common,
        page: names.foundPage,
        modelId: device?.modelId,
        connectionType: device?.transport,
      }),
  };
}

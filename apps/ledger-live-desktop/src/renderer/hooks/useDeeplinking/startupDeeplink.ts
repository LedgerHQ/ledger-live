import { deeplink } from "~/renderer/bridge";

let unsubscribe: (() => void) | undefined;

export function stopStartupDeeplinkListener() {
  unsubscribe?.();
  unsubscribe = undefined;
}

export function listenForStartupDeeplink(onOpen: (url: string) => void) {
  stopStartupDeeplinkListener();
  unsubscribe = deeplink.onOpen(url => {
    stopStartupDeeplinkListener();
    onOpen(url);
  });
}

import { readOnlyConfigStorage } from "@shared/app-config";
import { loadAppConfig } from "~/setup";
import createStore from "~/state-manager/configureStore";

/** A store whose app configuration selects the `ledgerKeyRing` option, as a build channel or the developer settings would. */
export function storeWithBackends(option: "prod" | "staging") {
  return createStore({
    fetchRemoteFlags: null,
    appConfig: loadAppConfig({
      selections: readOnlyConfigStorage(() => ({ ledgerKeyRing: option })),
      devValues: readOnlyConfigStorage(() => ({})),
    }),
  });
}

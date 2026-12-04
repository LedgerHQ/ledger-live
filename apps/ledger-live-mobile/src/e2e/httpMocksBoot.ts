import { LaunchArguments } from "react-native-launch-arguments";
import { setEnv } from "@shared/env";
import { appNetworkLogStore } from "./appNetworkLogStore";
import { mocksCountervalues, selectBootMocks } from "./bootRules";

if (process.env.DETOX === "1") {
  const args = LaunchArguments.value<Record<string, unknown>>();
  const launchRules = args["httpMocks"];
  const preset = process.env.E2E_HTTP_MOCKS;
  const status = {
    argKeys: Object.keys(args),
    received: launchRules !== undefined,
    length: launchRules === undefined ? 0 : JSON.stringify(launchRules).length,
    ...(preset ? { preset } : {}),
  };
  appNetworkLogStore.setLaunchRulesStatus(status);
  if (mocksCountervalues(preset)) setEnv("MOCK_COUNTERVALUES", "1");

  if (launchRules !== undefined || preset) {
    import("./httpMocks")
      .then(async ({ applyHttpHandlers, applyHttpMocks, parseHttpMockRules }) => {
        const mocks = selectBootMocks(launchRules, preset);
        let applied = 0;
        if (mocks?.kind === "launch-rules") {
          const rules = parseHttpMockRules(mocks.rules);
          applyHttpMocks(rules);
          applied = rules.length;
        } else if (mocks?.kind === "smoke-handlers") {
          const { default: handlers, fetchRoutedPrefixes } = await import("./smokeHandlers");
          const { routeThroughFetch } = await import("./fetchRouting");
          routeThroughFetch(fetchRoutedPrefixes);
          applyHttpHandlers(handlers);
          applied = handlers.length;
        }
        appNetworkLogStore.setLaunchRulesStatus({ ...status, applied });
      })
      .catch(error => {
        appNetworkLogStore.setLaunchRulesStatus({ ...status, error: String(error) });
        console.error("[E2E httpMocks] could not apply the boot mocks", error);
      });
  }
}

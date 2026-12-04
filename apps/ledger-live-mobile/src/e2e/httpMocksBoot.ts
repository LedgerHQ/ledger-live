import { LaunchArguments } from "react-native-launch-arguments";
import { appNetworkLogStore } from "./appNetworkLogStore";
import { selectBootRules } from "./bootRules";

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

  if (launchRules !== undefined || preset) {
    import("./httpMocks")
      .then(({ applyHttpMocks, parseHttpMockRules }) => {
        const rules = parseHttpMockRules(selectBootRules(launchRules, preset));
        applyHttpMocks(rules);
        appNetworkLogStore.setLaunchRulesStatus({ ...status, applied: rules.length });
      })
      .catch(error => {
        appNetworkLogStore.setLaunchRulesStatus({ ...status, error: String(error) });
        console.error("[E2E httpMocks] could not apply the boot rules", error);
      });
  }
}

import { LaunchArguments } from "react-native-launch-arguments";
import { appNetworkLogStore } from "./appNetworkLogStore";

if (process.env.DETOX === "1") {
  const args = LaunchArguments.value<Record<string, unknown>>();
  const launchRules = args["httpMocks"];
  const status = {
    argKeys: Object.keys(args),
    received: launchRules !== undefined,
    length: launchRules === undefined ? 0 : JSON.stringify(launchRules).length,
  };
  appNetworkLogStore.setLaunchRulesStatus(status);

  if (launchRules !== undefined) {
    import("./httpMocks")
      .then(({ applyHttpMocks, parseHttpMockRules }) => {
        const rules = parseHttpMockRules(launchRules);
        applyHttpMocks(rules);
        appNetworkLogStore.setLaunchRulesStatus({ ...status, applied: rules.length });
      })
      .catch(error => {
        appNetworkLogStore.setLaunchRulesStatus({ ...status, error: String(error) });
        console.error("[E2E httpMocks] could not apply the launch rules", error);
      });
  }
}

import { LaunchArguments } from "react-native-launch-arguments";
import { appNetworkLogStore } from "./appNetworkLogStore";

if (process.env.DETOX === "1") {
  const args = LaunchArguments.value();
  const rawRules = args["httpMocks"];
  const status = {
    argKeys: Object.keys(args),
    received: typeof rawRules === "string" && rawRules !== "",
    length: typeof rawRules === "string" ? rawRules.length : 0,
  };
  appNetworkLogStore.setLaunchRulesStatus(status);

  if (typeof rawRules === "string" && rawRules !== "") {
    import("./httpMocks")
      .then(({ applyHttpMocks, parseHttpMockRules }) => {
        const rules = parseHttpMockRules(JSON.parse(rawRules));
        applyHttpMocks(rules);
        appNetworkLogStore.setLaunchRulesStatus({ ...status, applied: rules.length });
      })
      .catch(error => {
        appNetworkLogStore.setLaunchRulesStatus({ ...status, error: String(error) });
        console.error("[E2E httpMocks] could not apply the launch rules", error);
      });
  }
}

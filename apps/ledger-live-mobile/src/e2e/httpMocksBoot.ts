import { LaunchArguments } from "react-native-launch-arguments";

const rawRules = LaunchArguments.value()["httpMocks"];

if (process.env.DETOX === "1" && typeof rawRules === "string" && rawRules !== "") {
  import("./httpMocks")
    .then(({ applyHttpMocks, parseHttpMockRules }) =>
      applyHttpMocks(parseHttpMockRules(JSON.parse(rawRules))),
    )
    .catch(error => console.error("[E2E httpMocks] could not apply the launch rules", error));
}

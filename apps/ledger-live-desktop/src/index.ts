/* eslint-disable @typescript-eslint/no-var-requires */
import { getEnv } from "@shared/env";
import { applyLaunchPolicy } from "./main/enforceLaunchPolicy";

applyLaunchPolicy();

if (getEnv("PLAYWRIGHT_RUN") && getEnv("MOCK")) {
  const timemachine = require("timemachine");
  timemachine.config({
    dateString: require("../tests/time").default,
  });
}

require("./main");

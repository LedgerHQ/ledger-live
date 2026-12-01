import { describeDebugHub } from "../../testing/debugMenuScenarios";
import { createWebDriver } from "../../testing/webDriver";

describeDebugHub(createWebDriver("desktop"));

import { describeDebugHub } from "../../testing/debugMenuScenarios";
import { createNativeDriver } from "../../testing/nativeDriver";

describeDebugHub(createNativeDriver("mobile"));

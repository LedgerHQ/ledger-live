import { describeDebugSectionMenu } from "../../testing/debugMenuScenarios";
import { createNativeDriver } from "../../testing/nativeDriver";

describeDebugSectionMenu(createNativeDriver("mobile"));

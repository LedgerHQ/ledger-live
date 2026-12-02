import React from "react";
import { LottieDebuggerView } from "./LottieDebuggerView";
import { useLottieDebuggerViewModel } from "./useLottieDebuggerViewModel";

const LottieDebugger = () => <LottieDebuggerView {...useLottieDebuggerViewModel()} />;

export default LottieDebugger;

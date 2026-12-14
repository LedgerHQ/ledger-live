import { createAction } from "@reduxjs/toolkit";

export const restoreDebugSettings = createAction("RESTORE_DEBUG_SETTINGS");
export const forgetDebugDevices = createAction("FORGET_DEBUG_DEVICES");

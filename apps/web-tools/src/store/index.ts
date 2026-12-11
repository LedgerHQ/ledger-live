import { getEnv } from "@shared/env";
import { createWebToolsStore } from "./createWebToolsStore";

export const store = createWebToolsStore(getEnv("LEDGER_CLIENT_VERSION"));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

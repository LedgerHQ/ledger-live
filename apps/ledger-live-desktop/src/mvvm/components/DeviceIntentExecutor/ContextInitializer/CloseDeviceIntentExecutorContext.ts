import { createContext } from "react";

/** Undefined outside the context initializer, where callers close their own dialog. */
export const CloseDeviceIntentExecutorContext = createContext<(() => void) | undefined>(undefined);

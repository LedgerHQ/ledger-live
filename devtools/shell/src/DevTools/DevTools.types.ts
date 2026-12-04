import { type ReactNode } from "react";
import { type DevToolsConfig, type ToolId } from "@devtools/registry";

/** Props common to every platform's DevTools entry. Platform entries extend this. */
export interface DevToolsBaseProps {
  readonly config?: DevToolsConfig;
  readonly footer?: ReactNode;
  readonly initialToolId?: ToolId;
}

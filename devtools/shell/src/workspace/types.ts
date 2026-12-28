import type { ToolId } from "@devtools/registry";

export type SidebarTool = Readonly<{
  id: ToolId;
  label: string;
}>;

export type SidebarGroupEntry = Readonly<{
  key: string;
  title: string;
  tools: readonly SidebarTool[];
}>;

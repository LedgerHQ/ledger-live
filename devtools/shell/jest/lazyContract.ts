import { existsSync } from "fs";
import { join } from "path";
import { tools, type DevToolsConfig, type ToolId } from "@devtools/registry";

export const registeredToolIds = Object.keys(tools) as ToolId[];

const DEVTOOLS_ROOT = join(__dirname, "..", "..");

const toolSourceDir = (id: ToolId) => join(DEVTOOLS_ROOT, id, "src") + "/";

/** Registered tools without a `devtools/<id>/src` folder, which `evaluatedToolIds` could never see. */
export const toolsWithoutSourceDir = (): ToolId[] =>
  registeredToolIds.filter(id => !existsSync(toolSourceDir(id)));

/** Tools whose source has been evaluated in the current Jest module registry. */
export function evaluatedToolIds(): ToolId[] {
  const evaluatedPaths = Object.keys(require.cache);
  return registeredToolIds.filter(id => {
    const dir = toolSourceDir(id);
    return evaluatedPaths.some(path => path.startsWith(dir));
  });
}

const envToolProps = () => ({
  envVars: [
    {
      key: "LAZY_CONTRACT_VAR",
      value: "1",
      defaultValue: "0",
      desc: "Variable rendered by the real env tool.",
      isOverridden: true,
    },
  ],
  onOverride: jest.fn(),
  onReset: jest.fn(),
});

/** Every registered tool enabled, with props only where a test opens the tool (`env`) and `{}` elsewhere. */
export const everyToolConfig = (): DevToolsConfig =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  registeredToolIds.map(id => ({
    id,
    config: id === "env" ? envToolProps() : {},
  })) as unknown as DevToolsConfig;

/** Categories shown on native, i.e. the ones holding at least one tool that targets native. */
export const nativeCategories = (): string[] => [
  ...new Set(
    Object.values(tools)
      .filter(tool => !tool.platform || tool.platform === "native")
      .map(tool => tool.category),
  ),
];

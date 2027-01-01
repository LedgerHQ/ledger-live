import { featureFlagCommands } from "./featureFlags/commands.ts";
import { settingCommands } from "./settings/commands.ts";
import type { Command, CommandDefinition, Options } from "./types.ts";

const HELP_COLUMN = 32;

const COMMAND_GROUPS = [featureFlagCommands, settingCommands];

const formatHelpLine = (call: string, description: string) =>
  `  ${call.padEnd(HELP_COLUMN - 2)}${description}`;

const formatGroupHelp = (group: readonly CommandDefinition[]) =>
  group
    .flatMap(({ name, help }) =>
      help.map(({ args, description }) => formatHelpLine(`${name} ${args}`, description)),
    )
    .join("\n");

export const USAGE = [
  "Usage: devtools/cli/src/main.ts <command> [--app <id|platform>]",
  formatHelpLine("apps", "List the connected apps"),
  ...COMMAND_GROUPS.map(formatGroupHelp),
].join("\n\n");

export function parseCommand(
  positionals: readonly string[],
  options: Options,
): Command | undefined {
  for (const { name, parse } of COMMAND_GROUPS.flat()) {
    const words = name.split(" ");
    const isSelected = words.every((word, index) => positionals[index] === word);
    if (isSelected) return parse(positionals.slice(words.length), options);
  }
  return undefined;
}

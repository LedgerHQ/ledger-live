import type { CommandDefinition } from "../types.ts";
import {
  getFlags,
  listFlags,
  parseFlagValue,
  resetAllFlags,
  resetFlags,
  setFlag,
  toggleFlags,
  type Flag,
} from "./featureFlags.ts";

const formatFlagLine = ({ id, overridden, value }: Flag) =>
  `${value.enabled ? "on " : "off"}  ${id}${overridden ? "  (overridden)" : ""}`;

const formatFlagLines = (flags: readonly Flag[]) =>
  flags.map(formatFlagLine).join("\n") || "No flag.";

/** The whole value of a single flag, one line per flag for several. */
const formatFlags = (flags: readonly Flag[]) =>
  flags.length === 1 ? JSON.stringify(flags[0], null, 2) : formatFlagLines(flags);

const parseToggle =
  (enabled: boolean): CommandDefinition["parse"] =>
  ids => {
    if (ids.length === 0) return undefined;
    return async app => formatFlags(await toggleFlags(app, ids, enabled));
  };

export const featureFlagCommands: readonly CommandDefinition[] = [
  {
    name: "flags list",
    help: [
      {
        args: "[--overridden]",
        description: "List every feature flag, or only the overridden ones",
      },
    ],
    parse: (args, { overridden }) => {
      if (args.length > 0) return undefined;
      return async app => {
        const flags = await listFlags(app);
        return formatFlagLines(overridden ? flags.filter(flag => flag.overridden) : flags);
      };
    },
  },
  {
    name: "flags get",
    help: [{ args: "<flag>...", description: "Print the resolved value of flags" }],
    parse: ids => {
      if (ids.length === 0) return undefined;
      return async app => formatFlags(await getFlags(app, ids));
    },
  },
  {
    name: "flags enable",
    help: [{ args: "<flag>...", description: 'Override "enabled" to true, keep the other fields' }],
    parse: parseToggle(true),
  },
  {
    name: "flags disable",
    help: [
      { args: "<flag>...", description: 'Override "enabled" to false, keep the other fields' },
    ],
    parse: parseToggle(false),
  },
  {
    name: "flags set",
    help: [{ args: "<flag> <json>", description: "Override the whole value" }],
    parse: args => {
      if (args.length !== 2) return undefined;
      const [id, json] = args;
      const value = parseFlagValue(json);
      return async app => formatFlags(await setFlag(app, id, value));
    },
  },
  {
    name: "flags reset",
    help: [
      { args: "<flag>...", description: "Clear the override of flags" },
      { args: "--all", description: "Clear every override" },
    ],
    parse: (ids, { all = false }) => {
      const hasIds = ids.length > 0;
      if (hasIds === all) return undefined;
      return all
        ? async app => formatFlagLines(await resetAllFlags(app))
        : async app => formatFlags(await resetFlags(app, ids));
    },
  },
];

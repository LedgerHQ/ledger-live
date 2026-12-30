import type { AppConnection } from "../connection/appConnection.ts";

export type Options = { overridden?: boolean; all?: boolean };

/** Runs on one app and returns the text to print. */
export type Command = (app: AppConnection) => Promise<string>;

export type CommandDefinition = {
  /** The words that select the command, such as `flags enable`. */
  name: string;
  /** One line of help for each way to call it. */
  help: readonly { args: string; description: string }[];
  /** Returns `undefined` when the arguments do not fit the command. */
  parse(args: readonly string[], options: Options): Command | undefined;
};

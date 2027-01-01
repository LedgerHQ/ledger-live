import type { z } from "zod";
import type { AppConnection } from "../connection/appConnection.ts";
import { CliError } from "../errors.ts";

/** Reads the part of the app state that `schema` describes. */
export async function readAppState<Schema extends z.ZodType>(
  app: AppConnection,
  schema: Schema,
  content: string,
): Promise<z.infer<Schema>> {
  const state = schema.safeParse(await app.readState());
  if (!state.success) {
    throw new CliError("UNREADABLE_STATE", `The app sent no readable ${content}.`, {
      cause: state.error,
    });
  }
  return state.data;
}

import { z } from "zod";
import type { AppConnection } from "../../connection/appConnection.ts";
import { CliError } from "../../errors.ts";
import { readAppState } from "../readAppState.ts";
import { suggestFlags } from "./suggestFlags.ts";

const FlagSchema = z.looseObject({ enabled: z.boolean().optional() });
const FlagMapSchema = z.record(z.string(), FlagSchema);
const StateSchema = z.object({
  featureFlags: z.object({ resolved: FlagMapSchema, overrides: FlagMapSchema }),
});

type FlagValue = z.infer<typeof FlagSchema>;

export type Flag = { id: string; overridden: boolean; value: FlagValue };

const setOverride = (key: string, value?: FlagValue) => ({
  type: "featureFlags/setOverride",
  payload: { key, value },
});

const clearAllOverrides = () => ({ type: "featureFlags/setAllOverrides", payload: {} });

export async function listFlags(app: AppConnection): Promise<Flag[]> {
  const { featureFlags } = await readAppState(app, StateSchema, "feature flags");
  const { resolved, overrides } = featureFlags;
  return Object.entries(resolved)
    .map(([id, value]) => ({ id, overridden: id in overrides, value }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** Fails on the first read if any id is unknown, so that no command is half applied. */
export async function getFlags(app: AppConnection, ids: readonly string[]): Promise<Flag[]> {
  const flags = await listFlags(app);
  const byId = new Map(flags.map(flag => [flag.id, flag]));
  const unknown = ids.filter(id => !byId.has(id));
  if (unknown.length > 0) {
    const knownIds = flags.map(flag => flag.id);
    throw new CliError(
      "UNKNOWN_FLAG",
      unknown.map(id => describeUnknownFlag(id, knownIds)).join("\n"),
    );
  }
  return ids.flatMap(id => byId.get(id) ?? []);
}

export async function setFlag(app: AppConnection, id: string, value: FlagValue): Promise<Flag[]> {
  await getFlags(app, [id]);
  return applyOverrides(app, new Map([[id, value]]));
}

/** Overrides `enabled` and keeps the other fields the app currently resolves. */
export async function toggleFlags(
  app: AppConnection,
  ids: readonly string[],
  enabled: boolean,
): Promise<Flag[]> {
  const flags = await getFlags(app, ids);
  return applyOverrides(
    app,
    new Map(flags.map(({ id, value }) => [id, { ...withoutResolutionMarkers(value), enabled }])),
  );
}

export async function resetFlags(app: AppConnection, ids: readonly string[]): Promise<Flag[]> {
  await getFlags(app, ids);
  ids.forEach(id => app.dispatch(setOverride(id)));
  return getFlags(app, ids);
}

/** Clears every override and returns the flags that had one. */
export async function resetAllFlags(app: AppConnection): Promise<Flag[]> {
  const overridden = new Set(
    (await listFlags(app)).filter(flag => flag.overridden).map(flag => flag.id),
  );
  app.dispatch(clearAllOverrides());
  return (await listFlags(app)).filter(flag => overridden.has(flag.id));
}

async function applyOverrides(
  app: AppConnection,
  values: ReadonlyMap<string, FlagValue>,
): Promise<Flag[]> {
  values.forEach((value, id) => app.dispatch(setOverride(id, value)));

  const flags = await getFlags(app, [...values.keys()]);
  const notApplied = flags.filter(flag => flag.value.enabled !== values.get(flag.id)?.enabled);
  if (notApplied.length > 0) {
    throw new CliError("STILL_NOT_APPLIED", notApplied.map(describeNotApplied).join("\n"));
  }
  return flags;
}

function describeUnknownFlag(id: string, knownIds: readonly string[]): string {
  const suggestions = suggestFlags(id, knownIds);
  const hint = suggestions.length
    ? `Closest: ${suggestions.join(", ")}.`
    : 'Run "flags list" to see them all.';
  return `The app has no feature flag "${id}". ${hint}`;
}

const describeNotApplied = ({ id, value }: Flag) =>
  `The override of "${id}" is saved, but the app still resolves it to enabled: ${value.enabled}. Its desktop_version or mobile_version probably excludes this app version: ${JSON.stringify(value)}`;

export function parseFlagValue(json: string): FlagValue {
  try {
    return FlagSchema.extend({ enabled: z.boolean() }).parse(JSON.parse(json));
  } catch (error) {
    throw new CliError(
      "INVALID_VALUE",
      'The value must be a JSON object with a boolean "enabled".',
      {
        cause: error,
      },
    );
  }
}

function withoutResolutionMarkers({
  enabledOverriddenForCurrentVersion: _version,
  enabledOverriddenForCurrentLanguage: _language,
  overriddenByEnv: _env,
  overridesRemote: _remote,
  ...value
}: FlagValue): FlagValue {
  return value;
}

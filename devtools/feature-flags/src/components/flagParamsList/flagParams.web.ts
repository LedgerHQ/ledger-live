export type FlagParamState = "on" | "off" | "empty" | "value";

export type FlagParam = Readonly<{
  key: string;
  state: FlagParamState;
  text: string;
  differsFromDefault: boolean;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function paramsOf(flag: unknown): Record<string, unknown> {
  return isRecord(flag) && isRecord(flag.params) ? flag.params : {};
}

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return isRecord(value) && Object.keys(value).length === 0;
}

function stateOf(value: unknown): FlagParamState {
  if (value === true) return "on";
  if (value === false) return "off";
  return isEmptyValue(value) ? "empty" : "value";
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value) ?? String(value);
}

export function listFlagParams(flag: unknown, defaultFlag: unknown): FlagParam[] {
  const defaults = paramsOf(defaultFlag);
  return Object.entries(paramsOf(flag)).map(([key, value]) => ({
    key,
    state: stateOf(value),
    text: textOf(value),
    differsFromDefault: JSON.stringify(value) !== JSON.stringify(defaults[key]),
  }));
}

export function isActiveFlagParam(param: FlagParam): boolean {
  return param.state === "on" || param.state === "value";
}

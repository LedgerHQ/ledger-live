import {
  LiveAppManifest,
  LiveAppManifestSchema,
  LiveAppManifestSchemaType,
} from "@ledgerhq/live-common/platform/types";
import { getDappFieldSchema, getDappNetworkFieldSchema } from "@ledgerhq/live-common/platform/dapp";
import { objectKeysType } from "@ledgerhq/live-common/helpers";
import type { FormField, NetworkSection, TextFormField } from "../types";
import { DEFAULT_VALUES, DESCRIPTIONS } from "./defaultValues";

type ZodLike = { safeParse: (value: unknown) => { success: boolean } };

const HIDDEN_KEYS = new Set(["apiVersion", "manifestVersion"]);
const LIST_SUGGESTION_KEYS = new Set(["permissions", "categories", "currencies"]);

const checkSchema = (schema: ZodLike | undefined, value: unknown) => ({
  required: !(schema?.safeParse(undefined).success ?? false),
  invalid: !(schema?.safeParse(value).success ?? false),
});

const describe = (label: string) => DESCRIPTIONS[label];

function textField(
  path: string,
  label: string,
  value: unknown,
  schema: ZodLike | undefined,
  autoFocus = false,
): TextFormField {
  return {
    kind: "text",
    path,
    label,
    description: describe(label),
    ...checkSchema(schema, value),
    value: String(value),
    valueType: typeof value === "number" ? "number" : "string",
    autoFocus,
  };
}

function buildContentFields(form: LiveAppManifest): FormField[] {
  const fields: FormField[] = [];
  for (const contentKey of objectKeysType(form.content)) {
    const value = form.content[contentKey]?.en;
    if (value === undefined) continue;
    const schema = LiveAppManifestSchema.shape.content.shape[contentKey];
    fields.push(
      textField(`content.${contentKey}.en`, contentKey, value, {
        safeParse: (v: unknown) => schema.safeParse(v === undefined ? undefined : { en: v }),
      }),
    );
  }
  return fields;
}

function buildTopLevelField(
  form: LiveAppManifest,
  key: keyof LiveAppManifestSchemaType,
  index: number,
  categories: string[],
  drafts: Record<string, string>,
): FormField {
  const value: unknown = form[key as keyof LiveAppManifest];
  const schema = LiveAppManifestSchema.shape[key];
  const base = { path: key, label: key, description: describe(key), ...checkSchema(schema, value) };

  if (key === "platforms") {
    return {
      ...base,
      kind: "choice",
      options: DEFAULT_VALUES.platforms,
      selected: Array.isArray(value) ? value.map(String) : [],
      multiple: true,
    };
  }
  if (key === "visibility" || key === "branch") {
    return {
      ...base,
      kind: "choice",
      options: DEFAULT_VALUES[key],
      selected: [String(value)],
      multiple: false,
    };
  }
  if (LIST_SUGGESTION_KEYS.has(key) || Array.isArray(value)) {
    const suggestions =
      key === "categories"
        ? categories
        : LIST_SUGGESTION_KEYS.has(key)
          ? DEFAULT_VALUES[key as "permissions" | "currencies"]
          : [];
    return {
      ...base,
      kind: "list",
      values: Array.isArray(value) ? value.map(String) : [],
      suggestions,
      draft: drafts[key] ?? "",
    };
  }
  if (typeof value === "boolean") return { ...base, kind: "switch", value };
  return textField(key, key, value, schema, index === 0);
}

export function buildFields(
  form: LiveAppManifest,
  categories: string[],
  drafts: Record<string, string>,
): FormField[] {
  const fields: FormField[] = [];
  objectKeysType(form).forEach((key, index) => {
    if (key === "dapp" || HIDDEN_KEYS.has(key)) return;
    if (key === "content") {
      fields.push(...buildContentFields(form));
      return;
    }
    if (!(key in LiveAppManifestSchema.shape)) return;
    fields.push(
      buildTopLevelField(form, key as keyof LiveAppManifestSchemaType, index, categories, drafts),
    );
  });
  return fields;
}

export function buildDappFields(form: LiveAppManifest): FormField[] {
  const { dapp } = form;
  if (!dapp) return [];
  const fields: FormField[] = [];
  for (const dappKey of objectKeysType(dapp)) {
    if (dappKey === "networks") continue;
    const value = dapp[dappKey];
    const path = `dapp.${dappKey}`;
    const schema = getDappFieldSchema(dapp.provider, dappKey);
    if (dappKey === "provider") {
      fields.push({
        kind: "choice",
        path,
        label: dappKey,
        description: describe(dappKey),
        ...checkSchema(schema, value),
        options: DEFAULT_VALUES.provider,
        selected: [String(value)],
        multiple: false,
      });
      continue;
    }
    fields.push(textField(path, dappKey, value, schema));
  }
  return fields;
}

export function buildNetworks(form: LiveAppManifest): NetworkSection[] {
  const { dapp } = form;
  if (!dapp) return [];
  return dapp.networks.map((network, index) => ({
    title: `networks ${index + 1}`,
    fields: Object.entries(network)
      .filter(([, value]) => value !== undefined)
      .map(([networkKey, value]) =>
        textField(
          `dapp.networks.${index}.${networkKey}`,
          networkKey,
          value,
          getDappNetworkFieldSchema(dapp.provider, networkKey),
        ),
      ),
  }));
}

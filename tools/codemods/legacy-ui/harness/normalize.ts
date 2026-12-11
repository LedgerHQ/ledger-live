import { rowOf } from "../src/rows.ts";

export type FlatStyle = Readonly<Record<string, unknown>>;

const EDGES = ["Top", "Right", "Bottom", "Left"] as const;

const CORNERS = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const;

const REACT_NATIVE_DEFAULTS: Readonly<Record<string, unknown>> = {
  display: "flex",
  flexDirection: "column",
  flexShrink: 0,
};

const EDGE_GROUPS = ["margin", "padding"] as const;

function expandEdges(style: Record<string, unknown>, group: (typeof EDGE_GROUPS)[number]): void {
  const sides = {
    [group]: EDGES,
    [`${group}Horizontal`]: ["Left", "Right"],
    [`${group}Vertical`]: ["Top", "Bottom"],
  } as const;
  const resolved = new Map<string, unknown>();
  for (const [shorthand, edges] of Object.entries(sides)) {
    if (style[shorthand] === undefined) continue;
    for (const edge of edges) resolved.set(`${group}${edge}`, style[shorthand]);
    delete style[shorthand];
  }
  for (const [key, value] of resolved) style[key] ??= value;
}

function expandCorners(style: Record<string, unknown>): void {
  const radius = style.borderRadius;
  if (radius === undefined) return;
  delete style.borderRadius;
  for (const corner of CORNERS) style[`border${corner}Radius`] ??= radius;
}

function expandFlex(style: Record<string, unknown>): void {
  const { flex } = style;
  if (typeof flex === "number" && flex > 0) {
    delete style.flex;
    style.flexGrow ??= flex;
    style.flexBasis ??= 0;
  }
  const { flexGrow, flexBasis } = style;
  if (typeof flexGrow === "number" && flexGrow > 0 && flexBasis === 0) delete style.flexShrink;
}

/** Expands shorthands, drops React Native defaults and undefined, makes positive `flex` one form. */
export function normalizeStyle(style: FlatStyle | null | undefined): FlatStyle {
  const normalized: Record<string, unknown> = { ...style };
  for (const group of EDGE_GROUPS) expandEdges(normalized, group);
  expandCorners(normalized);
  expandFlex(normalized);
  const keepsZeroShrink = typeof normalized.flex === "number" && normalized.flex < 0;
  for (const [key, value] of Object.entries(normalized)) {
    const isDefault =
      REACT_NATIVE_DEFAULTS[key] === value && !(keepsZeroShrink && key === "flexShrink");
    if (value === undefined || value === null || isDefault) delete normalized[key];
  }
  return normalized;
}

const REACT_NATIVE_PROP_DEFAULTS: Readonly<Record<string, unknown>> = { horizontal: false };

const MOVED_TO_STYLE_ROWS = [
  "layout-passthrough",
  "spacing-scale",
  "offset-scale",
  "radius-scale",
] as const;

const NATIVE_BOX_EDGE = /^(margin|padding)(Top|Right|Bottom|Left)?$/;

function isLayoutAttribute(key: string): boolean {
  return (
    rowOf(key, ["layout-passthrough", "offset-scale", "radius-scale"]) !== undefined ||
    NATIVE_BOX_EDGE.test(key)
  );
}

/** The top-level host props that React Native reads as layout attributes, so the style compare can count them. */
export function hostLayoutAttributes(
  props: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  return Object.fromEntries(Object.entries(props).filter(([key]) => isLayoutAttribute(key)));
}

function isTestEnvironmentProp(key: string): boolean {
  return key === "style" || key === "jestInlineStyle";
}

/** Drops `style` and what React Native ignores on a host: undefined, defaults, and the props the codemod moves into style, which styled-components forwards to the host. */
export function normalizeHostProps(
  props: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  return Object.fromEntries(
    Object.entries(props).filter(
      ([key, value]) =>
        value !== undefined &&
        !isTestEnvironmentProp(key) &&
        REACT_NATIVE_PROP_DEFAULTS[key] !== value &&
        rowOf(key, MOVED_TO_STYLE_ROWS) === undefined,
    ),
  );
}

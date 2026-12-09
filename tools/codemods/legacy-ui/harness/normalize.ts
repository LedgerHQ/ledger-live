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
  const { flex, flexGrow, flexBasis } = style;
  if (typeof flex === "number" && flex > 0) {
    delete style.flex;
    style.flexGrow = flex;
    style.flexBasis = 0;
  }
  if (typeof flexGrow === "number" && flexGrow > 0 && flexBasis === 0) delete style.flexShrink;
}

/** Expands shorthands, drops React Native defaults and undefined, makes positive `flex` one form. */
export function normalizeStyle(style: FlatStyle | null | undefined): FlatStyle {
  const normalized: Record<string, unknown> = { ...style };
  for (const group of EDGE_GROUPS) expandEdges(normalized, group);
  expandCorners(normalized);
  expandFlex(normalized);
  for (const [key, value] of Object.entries(normalized)) {
    if (value === undefined || value === null || REACT_NATIVE_DEFAULTS[key] === value) {
      delete normalized[key];
    }
  }
  return normalized;
}

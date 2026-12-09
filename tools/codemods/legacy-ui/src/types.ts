export type RecipeId = "scroll-container" | "box-flex";

export type RowId =
  | "scroll-container"
  | "rn-passthrough"
  | "layout-passthrough"
  | "spacing-scale"
  | "offset-scale"
  | "radius-scale";

export type LeftInPlaceReason =
  | "spread"
  | "styled-wrapper"
  | "style-and-system-prop"
  | "color"
  | "unlisted-prop"
  | "non-jsx-reference"
  | "props-type-import"
  | "children-as-items"
  | "name-conflict"
  | "gap-unverified"
  | "off-scale"
  | "percent"
  | "auto";

export type TransformOptions = {
  readonly recipes: readonly RecipeId[];
  readonly fileName: string;
};

export type LeftInPlaceEntry = {
  readonly component: string;
  readonly prop: string;
  readonly line: number;
  readonly reason: LeftInPlaceReason;
  readonly action: "kept" | "moved-to-style";
};

export type FileReport = {
  readonly converted: readonly { readonly row: RowId; readonly line: number }[];
  readonly leftInPlace: readonly LeftInPlaceEntry[];
};

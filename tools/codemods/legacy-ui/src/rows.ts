import type { MovedReason } from "./reasons.ts";
import type { RowId } from "./types.ts";
import { radii, space } from "./scales.ts";
import {
  negatedToken,
  OFFSET_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  tokenOf,
  type TokenEntry,
} from "./tokens.ts";

const MARGIN_STYLES: Readonly<Record<string, readonly string[]>> = {
  m: ["margin"],
  margin: ["margin"],
  mt: ["marginTop"],
  marginTop: ["marginTop"],
  mr: ["marginRight"],
  marginRight: ["marginRight"],
  mb: ["marginBottom"],
  marginBottom: ["marginBottom"],
  ml: ["marginLeft"],
  marginLeft: ["marginLeft"],
  mx: ["marginLeft", "marginRight"],
  marginX: ["marginLeft", "marginRight"],
  my: ["marginTop", "marginBottom"],
  marginY: ["marginTop", "marginBottom"],
};

const PADDING_STYLES: Readonly<Record<string, readonly string[]>> = {
  p: ["padding"],
  padding: ["padding"],
  pt: ["paddingTop"],
  paddingTop: ["paddingTop"],
  pr: ["paddingRight"],
  paddingRight: ["paddingRight"],
  pb: ["paddingBottom"],
  paddingBottom: ["paddingBottom"],
  pl: ["paddingLeft"],
  paddingLeft: ["paddingLeft"],
  px: ["paddingLeft", "paddingRight"],
  paddingX: ["paddingLeft", "paddingRight"],
  py: ["paddingTop", "paddingBottom"],
  paddingY: ["paddingTop", "paddingBottom"],
};

const COLOR_PROPS: ReadonlySet<string> = new Set(["bg", "backgroundColor", "color", "borderColor"]);

const SCROLL_CONTAINER_PROPS: readonly string[] = [
  "horizontal",
  "contentContainerStyle",
  "showsHorizontalScrollIndicator",
  "onScroll",
  "ref",
  "key",
  "style",
  "alwaysBounceHorizontal",
  "alwaysBounceVertical",
  "automaticallyAdjustContentInsets",
  "automaticallyAdjustKeyboardInsets",
  "automaticallyAdjustsScrollIndicatorInsets",
  "bounces",
  "bouncesZoom",
  "canCancelContentTouches",
  "centerContent",
  "contentInset",
  "contentInsetAdjustmentBehavior",
  "contentOffset",
  "decelerationRate",
  "directionalLockEnabled",
  "disableIntervalMomentum",
  "disableScrollViewPanResponder",
  "endFillColor",
  "fadingEdgeLength",
  "indicatorStyle",
  "invertStickyHeaders",
  "keyboardDismissMode",
  "keyboardShouldPersistTaps",
  "maintainVisibleContentPosition",
  "maximumZoomScale",
  "minimumZoomScale",
  "nestedScrollEnabled",
  "onContentSizeChange",
  "onMomentumScrollBegin",
  "onMomentumScrollEnd",
  "onScrollBeginDrag",
  "onScrollEndDrag",
  "onScrollToTop",
  "overScrollMode",
  "pagingEnabled",
  "persistentScrollbar",
  "pinchGestureEnabled",
  "refreshControl",
  "removeClippedSubviews",
  "scrollBarThumbImage",
  "scrollEnabled",
  "scrollEventThrottle",
  "scrollIndicatorInsets",
  "scrollToOverflowEnabled",
  "scrollsToTop",
  "showsVerticalScrollIndicator",
  "snapToAlignment",
  "snapToEnd",
  "snapToInterval",
  "snapToOffsets",
  "snapToStart",
  "stickyHeaderHiddenOnScroll",
  "stickyHeaderIndices",
  "zoomScale",
];

const RN_PASSTHROUGH_PROPS: readonly string[] = [
  "testID",
  "nativeID",
  "onLayout",
  "pointerEvents",
  "accessible",
  "accessibilityLabel",
  "accessibilityHint",
  "accessibilityRole",
  "accessibilityState",
  "accessibilityValue",
  "accessibilityActions",
  "onAccessibilityAction",
  "accessibilityLiveRegion",
  "accessibilityElementsHidden",
  "accessibilityViewIsModal",
  "accessibilityIgnoresInvertColors",
  "importantForAccessibility",
  "accessibilityLanguage",
];

const LAYOUT_PASSTHROUGH_PROPS: readonly string[] = [
  "alignItems",
  "flexDirection",
  "justifyContent",
  "flex",
  "alignSelf",
  "position",
  "zIndex",
  "opacity",
  "overflow",
];

const OFFSET_STYLES: Readonly<Record<string, readonly string[]>> = {
  top: ["top"],
  right: ["right"],
  bottom: ["bottom"],
  left: ["left"],
};

const RADIUS_STYLES: Readonly<Record<string, readonly string[]>> = {
  borderRadius: ["borderRadius"],
};

const GAP_PROPS: ReadonlySet<string> = new Set(["rowGap", "columnGap"]);

const ARIA_PROP = /^aria-[a-z]+$/;

const ROWS: Readonly<Record<RowId, ReadonlySet<string>>> = {
  "scroll-container": new Set(SCROLL_CONTAINER_PROPS),
  "rn-passthrough": new Set(RN_PASSTHROUGH_PROPS),
  "layout-passthrough": new Set(LAYOUT_PASSTHROUGH_PROPS),
  "spacing-scale": new Set([...Object.keys(MARGIN_STYLES), ...Object.keys(PADDING_STYLES)]),
  "offset-scale": new Set(Object.keys(OFFSET_STYLES)),
  "radius-scale": new Set(Object.keys(RADIUS_STYLES)),
};

export function rowOf(prop: string, rows: readonly RowId[]): RowId | undefined {
  return rows.find(
    row => ROWS[row].has(prop) || (row === "rn-passthrough" && ARIA_PROP.test(prop)),
  );
}

export function isColorProp(prop: string): boolean {
  return COLOR_PROPS.has(prop);
}

export function isSpaceProp(prop: string): boolean {
  return Object.hasOwn(MARGIN_STYLES, prop) || Object.hasOwn(PADDING_STYLES, prop);
}

export function isGapProp(prop: string): boolean {
  return GAP_PROPS.has(prop);
}

export type StyleEntries = readonly (readonly [string, number | string])[];

export type SpaceResolution = {
  readonly styles: StyleEntries;
  readonly reason?: MovedReason;
};

export type TokenResolution =
  | { readonly lx: readonly (readonly [string, string])[] }
  | { readonly style: StyleEntries; readonly reason: MovedReason };

const PERCENT = /^-?\d+(\.\d+)?%$/;

type ScaleRead = { readonly px: number; readonly index?: number };

function readScaleIndex(
  value: number,
  scale: readonly number[],
  allowNegative: boolean,
): ScaleRead {
  const index = Math.abs(value);
  const onScale = Number.isInteger(index) && index < scale.length && (value >= 0 || allowNegative);
  if (!onScale) return { px: value };
  return { px: value < 0 ? -scale[index] : scale[index], index };
}

export function resolveSpace(prop: string, value: number | string): SpaceResolution | undefined {
  const keys = MARGIN_STYLES[prop] ?? PADDING_STYLES[prop];
  if (!keys) return undefined;
  const styles = (resolved: number | string): SpaceResolution["styles"] =>
    keys.map(key => [key, resolved] as const);

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return undefined;
    const { px, index } = readScaleIndex(value, space, Object.hasOwn(MARGIN_STYLES, prop));
    return index !== undefined
      ? { styles: styles(px) }
      : { styles: styles(px), reason: "off-scale" };
  }
  if (value === "auto") return { styles: styles(value), reason: "auto" };
  if (PERCENT.test(value)) return { styles: styles(value), reason: "percent" };
  return undefined;
}

type ScaledProp = {
  readonly keys: readonly string[];
  readonly scale: readonly number[];
  readonly table: readonly TokenEntry[];
  readonly allowNegative: boolean;
  readonly allowAuto: boolean;
};

function scaledPropOf(prop: string): ScaledProp | undefined {
  const margin = MARGIN_STYLES[prop];
  if (margin) {
    return {
      keys: margin,
      scale: space,
      table: SPACING_TOKENS,
      allowNegative: true,
      allowAuto: true,
    };
  }
  const padding = PADDING_STYLES[prop];
  if (padding) {
    return {
      keys: padding,
      scale: space,
      table: SPACING_TOKENS,
      allowNegative: false,
      allowAuto: true,
    };
  }
  const offset = OFFSET_STYLES[prop];
  if (offset) {
    return {
      keys: offset,
      scale: space,
      table: OFFSET_TOKENS,
      allowNegative: false,
      allowAuto: true,
    };
  }
  const radius = RADIUS_STYLES[prop];
  if (radius) {
    return {
      keys: radius,
      scale: radii,
      table: RADIUS_TOKENS,
      allowNegative: false,
      allowAuto: false,
    };
  }
  return undefined;
}

/** Resolves a scaled prop of `Box` and `Flex` to Lumen tokens, or to the literal native-ui resolves it to. */
export function resolveToken(prop: string, value: number | string): TokenResolution | undefined {
  const scaled = scaledPropOf(prop);
  if (!scaled) return undefined;
  const style = (resolved: number | string, reason: MovedReason) => ({
    style: scaled.keys.map(key => [key, resolved] as const),
    reason,
  });

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return undefined;
    const { px, index } = readScaleIndex(value, scaled.scale, scaled.allowNegative);
    const token = index === undefined ? undefined : tokenOf(scaled.table, index);
    if (token === undefined) return style(px, "off-scale");
    const resolved = value < 0 ? negatedToken(token) : token;
    return { lx: scaled.keys.map(key => [key, resolved] as const) };
  }
  if (value === "auto" && scaled.allowAuto) return style(value, "auto");
  if (PERCENT.test(value)) return style(value, "percent");
  return undefined;
}

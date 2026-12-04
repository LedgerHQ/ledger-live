import type { RowId } from "./types.ts";
import { space } from "./scales.ts";

// Space props are styled-system's `space` (the only system props native-ui's ScrollContainer applies).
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

// The `scroll-container` row: what the ScrollContainer props pass to Animated.ScrollView untouched,
// besides the space props. These are the React Native ScrollViewProps that rn-passthrough does not own.
const SCROLL_CONTAINER_PROPS: readonly string[] = [
  "horizontal",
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

// The `rn-passthrough` row: React Native props that every converted element keeps as they are.
const RN_PASSTHROUGH_PROPS: readonly string[] = [
  "testID",
  "nativeID",
  "onLayout",
  "pointerEvents",
  "contentContainerStyle",
  "showsHorizontalScrollIndicator",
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

const ARIA_PROP = /^aria-[a-z]+$/;

const ROWS: Readonly<Record<RowId, ReadonlySet<string>>> = {
  "scroll-container": new Set(SCROLL_CONTAINER_PROPS),
  "rn-passthrough": new Set(RN_PASSTHROUGH_PROPS),
};

/**
 * The first of `rows` that lists `prop`; undefined when none does, which is the default deny. A
 * recipe passes only the rows it accepts.
 */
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

export type SpaceResolution = {
  /** The style entries the prop becomes, in order. */
  readonly styles: readonly (readonly [string, number | string])[];
  /** Set when the value is not an index of the space scale and is kept as written. */
  readonly reason?: "off-scale" | "percent" | "auto";
};

const PERCENT = /^-?\d+(\.\d+)?%$/;

function resolveNumber(value: number, allowNegative: boolean): { px: number; onScale: boolean } {
  const index = Math.abs(value);
  const onScale = Number.isInteger(index) && index < space.length && (value >= 0 || allowNegative);
  if (!onScale) return { px: value, onScale: false };
  return { px: value < 0 ? -space[index] : space[index], onScale: true };
}

/**
 * What styled-system's `space` makes of one literal: margins read a negative index as the negated
 * scale entry, paddings do not. Undefined when the value is not a number, `"auto"` or a percentage.
 */
export function resolveSpace(prop: string, value: number | string): SpaceResolution | undefined {
  const keys = MARGIN_STYLES[prop] ?? PADDING_STYLES[prop];
  if (!keys) return undefined;
  const styles = (resolved: number | string): SpaceResolution["styles"] =>
    keys.map(key => [key, resolved] as const);

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return undefined;
    const { px, onScale } = resolveNumber(value, Object.hasOwn(MARGIN_STYLES, prop));
    return onScale ? { styles: styles(px) } : { styles: styles(px), reason: "off-scale" };
  }
  if (value === "auto") return { styles: styles(value), reason: "auto" };
  if (PERCENT.test(value)) return { styles: styles(value), reason: "percent" };
  return undefined;
}

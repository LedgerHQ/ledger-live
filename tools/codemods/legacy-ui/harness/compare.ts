import { isDeepStrictEqual } from "node:util";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import type { HostNode } from "./render.tsx";
import {
  isLayoutAttribute,
  normalizeHostProps,
  normalizeStyle,
  type FlatStyle,
} from "./normalize.ts";

export type Difference =
  | {
      readonly kind: "style" | "prop" | "text";
      readonly node: number;
      readonly key: string;
      readonly before: unknown;
      readonly after: unknown;
    }
  | { readonly kind: "structure"; readonly before: string; readonly after: string };

/** Folds the host props in key order, as React Native does: the last one to set a layout key wins. */
export function flattenedStyle(node: HostNode): FlatStyle {
  const merged: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node.props)) {
    if (key === "style") {
      Object.assign(merged, StyleSheet.flatten(value as StyleProp<ViewStyle>));
    } else if (isLayoutAttribute(key)) {
      merged[key] = value;
    }
  }
  return normalizeStyle(merged as FlatStyle);
}

function describeTree(nodes: readonly HostNode[]): string {
  return nodes.map(node => `${node.path} ${node.type}`).join(", ");
}

function sameValue(before: unknown, after: unknown): boolean {
  if (typeof before === "function" && typeof after === "function") return true;
  return isDeepStrictEqual(before, after);
}

function differencesOf(
  kind: "style" | "prop" | "text",
  node: number,
  before: Readonly<Record<string, unknown>>,
  after: Readonly<Record<string, unknown>>,
): readonly Difference[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys
    .filter(key => !sameValue(before[key], after[key]))
    .map(key => ({ kind, node, key, before: before[key], after: after[key] }));
}

function propsOf(node: HostNode): Readonly<Record<string, unknown>> {
  return normalizeHostProps(node.props);
}

export function compareTrees(
  before: readonly HostNode[],
  after: readonly HostNode[],
): readonly Difference[] {
  const sameShape =
    before.length === after.length &&
    before.every(
      (node, index) => node.type === after[index].type && node.path === after[index].path,
    );
  if (!sameShape) {
    return [{ kind: "structure", before: describeTree(before), after: describeTree(after) }];
  }
  return before.flatMap((node, index) => [
    ...differencesOf("style", index, flattenedStyle(node), flattenedStyle(after[index])),
    ...differencesOf("prop", index, propsOf(node), propsOf(after[index])),
    ...differencesOf("text", index, node.texts, after[index].texts),
  ]);
}

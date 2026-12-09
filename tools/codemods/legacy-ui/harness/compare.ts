import { isDeepStrictEqual } from "node:util";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import type { HostNode } from "./render.tsx";
import { normalizeStyle, type FlatStyle } from "./normalize.ts";

export type StyleDifference =
  | {
      readonly kind: "style";
      readonly node: number;
      readonly key: string;
      readonly before: unknown;
      readonly after: unknown;
    }
  | { readonly kind: "structure"; readonly before: string; readonly after: string };

export function flattenedStyle(node: HostNode): FlatStyle {
  return normalizeStyle(StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) as FlatStyle);
}

function describeTree(nodes: readonly HostNode[]): string {
  return nodes.map(node => `${node.path} ${node.type}`).join(", ");
}

function differencesOf(
  node: number,
  before: FlatStyle,
  after: FlatStyle,
): readonly StyleDifference[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys
    .filter(key => !isDeepStrictEqual(before[key], after[key]))
    .map(key => ({ kind: "style", node, key, before: before[key], after: after[key] }));
}

export function compareTrees(
  before: readonly HostNode[],
  after: readonly HostNode[],
): readonly StyleDifference[] {
  const sameShape =
    before.length === after.length &&
    before.every(
      (node, index) => node.type === after[index].type && node.path === after[index].path,
    );
  if (!sameShape) {
    return [{ kind: "structure", before: describeTree(before), after: describeTree(after) }];
  }
  return before.flatMap((node, index) =>
    differencesOf(index, flattenedStyle(node), flattenedStyle(after[index])),
  );
}

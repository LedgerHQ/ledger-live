import type { ReactElement } from "react";
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestRendererJSON,
} from "react-test-renderer";
import { AppThemeProviders } from "./AppThemeProviders.tsx";

/** A host node and where it sits: the child indexes from the root, such as `0.1.0`. `texts` holds its string children by child index. */
export type HostNode = ReactTestRendererJSON & {
  readonly path: string;
  readonly texts: Readonly<Record<string, string>>;
};

function hostNodesOf(node: ReactTestRendererJSON, path: string): readonly HostNode[] {
  const children = node.children ?? [];
  const texts: Record<string, string> = {};
  children.forEach((child, index) => {
    if (typeof child === "string") texts[index] = child;
  });
  return [
    { ...node, path, texts },
    ...children.flatMap((child, index) =>
      typeof child === "string" ? [] : hostNodesOf(child, `${path}.${index}`),
    ),
  ];
}

export function renderHostNodes(element: ReactElement): readonly HostNode[] {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<AppThemeProviders>{element}</AppThemeProviders>);
  });
  const tree = renderer?.toJSON() ?? [];
  return (Array.isArray(tree) ? tree : [tree]).flatMap((root, index) =>
    hostNodesOf(root, String(index)),
  );
}

import type { ReactElement } from "react";
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestRendererJSON,
} from "react-test-renderer";
import { AppThemeProviders } from "./AppThemeProviders.tsx";

/** A host node and where it sits: the child indexes from the root, such as `0.1.0`. */
export type HostNode = ReactTestRendererJSON & { readonly path: string };

function hostNodesOf(node: ReactTestRendererJSON, path: string): readonly HostNode[] {
  const children = (node.children ?? []).filter(
    (child): child is ReactTestRendererJSON => typeof child !== "string",
  );
  return [
    { ...node, path },
    ...children.flatMap((child, index) => hostNodesOf(child, `${path}.${index}`)),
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

import type { ReactElement } from "react";
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestRendererJSON,
} from "react-test-renderer";
import { AppThemeProviders } from "./AppThemeProviders.tsx";

export type HostNode = ReactTestRendererJSON;

function hostNodesOf(node: HostNode): readonly HostNode[] {
  const children = (node.children ?? []).filter(
    (child): child is HostNode => typeof child !== "string",
  );
  return [node, ...children.flatMap(hostNodesOf)];
}

export function renderHostNodes(element: ReactElement): readonly HostNode[] {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<AppThemeProviders>{element}</AppThemeProviders>);
  });
  const tree = renderer?.toJSON() ?? [];
  return (Array.isArray(tree) ? tree : [tree]).flatMap(hostNodesOf);
}

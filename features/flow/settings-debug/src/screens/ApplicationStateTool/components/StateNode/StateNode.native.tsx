import React from "react";
import { StateNodeView } from "./StateNodeView";
import { useStateNodeViewModel, type StateNodeProps } from "./useStateNodeViewModel";

export function StateNode(props: StateNodeProps) {
  return (
    <StateNodeView
      {...useStateNodeViewModel(props)}
      renderChildren={(children, rowPath) => (
        <StateNode data={children} path={rowPath} onEdit={props.onEdit} />
      )}
    />
  );
}

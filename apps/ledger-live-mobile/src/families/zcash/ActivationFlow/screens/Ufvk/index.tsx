import React from "react";
import { UfvkView } from "./UfvkView";
import { useUfvkViewModel, type UfvkProps } from "./useUfvkViewModel";

export default function Ufvk(props: UfvkProps) {
  return <UfvkView {...useUfvkViewModel(props)} />;
}

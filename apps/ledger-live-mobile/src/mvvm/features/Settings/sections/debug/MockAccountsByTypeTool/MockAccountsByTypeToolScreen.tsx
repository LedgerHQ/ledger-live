import React from "react";
import { MockAccountsByTypeToolView } from "./MockAccountsByTypeToolView";
import { useMockAccountsByTypeToolViewModel } from "./useMockAccountsByTypeToolViewModel";

export function MockAccountsByTypeToolScreen() {
  return <MockAccountsByTypeToolView {...useMockAccountsByTypeToolViewModel()} />;
}

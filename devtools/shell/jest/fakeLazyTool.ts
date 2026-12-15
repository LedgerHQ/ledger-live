import { createElement } from "react";
import { fakeToolEvaluations } from "./fakeToolEvaluations";

fakeToolEvaluations.push("fakeLazyTool");

export default function FakeLazyTool() {
  return createElement("p", null, "Fake lazy tool body");
}

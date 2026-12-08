import { createElement } from "react";
import { Text } from "react-native";
import { fakeToolEvaluations } from "./fakeToolEvaluations";

fakeToolEvaluations.push("fakeLazyTool");

export default function FakeLazyTool() {
  return createElement(Text, null, "Fake lazy tool body");
}

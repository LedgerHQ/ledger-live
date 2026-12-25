import { describe, expect, it } from "@jest/globals";
import { ScrollContainer } from "@ledgerhq/native-ui";
import { Text, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { compareTrees } from "../../harness/compare.ts";
import { renderHostNodes } from "../../harness/render.tsx";

type SpaceProps = { readonly mt?: number; readonly mb?: number; readonly px?: number };

const CASES: readonly (readonly [string, SpaceProps, ViewStyle])[] = [
  ["a vertical margin", { mt: 3, mb: 2 }, { marginTop: 8, marginBottom: 4 }],
  ["a horizontal padding", { px: 4 }, { paddingLeft: 12, paddingRight: 12 }],
  ["a margin off the scale", { mt: 15 }, { marginTop: 15 }],
];

describe("ScrollContainer", () => {
  it.each(CASES)("renders %s like Animated.ScrollView", (_label, props, style) => {
    const before = renderHostNodes(
      <ScrollContainer {...props}>
        <Text>content</Text>
      </ScrollContainer>,
    );
    const after = renderHostNodes(
      <Animated.ScrollView style={style}>
        <Text>content</Text>
      </Animated.ScrollView>,
    );
    expect(before[0].type).toBe("RCTScrollView");
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("keeps the scroll direction", () => {
    const before = renderHostNodes(
      <ScrollContainer horizontal>
        <Text>content</Text>
      </ScrollContainer>,
    );
    const after = renderHostNodes(
      <Animated.ScrollView horizontal>
        <Text>content</Text>
      </Animated.ScrollView>,
    );
    expect(before[0].props.horizontal).toBe(true);
    expect(after[0].props.horizontal).toBe(true);
  });
});

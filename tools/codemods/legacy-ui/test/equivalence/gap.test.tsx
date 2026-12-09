import { describe, expect, it } from "@jest/globals";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { Flex } from "@ledgerhq/native-ui";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { compareTrees } from "../../harness/compare.ts";
import { normalizeStyle } from "../../harness/normalize.ts";
import { renderHostNodes, type HostNode } from "../../harness/render.tsx";

function withHostGapProps(node: HostNode): HostNode {
  const { rowGap, columnGap } = node.props;
  const style = normalizeStyle({
    ...StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>),
    rowGap,
    columnGap,
  });
  return { ...node, props: { style } };
}

describe("rowGap and columnGap", () => {
  const native = renderHostNodes(<Flex rowGap={4} columnGap={8} />);

  it("reach the host as top-level props, not as style", () => {
    expect(native[0].props).toMatchObject({ rowGap: 4, columnGap: 8 });
    expect(StyleSheet.flatten(native[0].props.style as StyleProp<ViewStyle>)).not.toHaveProperty(
      "rowGap",
    );
  });

  it("are pixels, not indexes of the space scale", () => {
    const lumen = renderHostNodes(<Box lx={{ rowGap: "s4", columnGap: "s8" }} />);
    expect(compareTrees(native.map(withHostGapProps), lumen)).toEqual([]);
  });

  it("differ from the token of the same index on the space scale", () => {
    const lumen = renderHostNodes(<Box lx={{ rowGap: "s12", columnGap: "s24" }} />);
    expect(compareTrees(native.map(withHostGapProps), lumen)).not.toEqual([]);
  });
});

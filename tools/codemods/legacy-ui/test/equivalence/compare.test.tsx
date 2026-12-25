import { describe, expect, it } from "@jest/globals";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { Flex } from "@ledgerhq/native-ui";
import { Text, View, type FlexStyle, type ViewProps } from "react-native";
import { compareTrees } from "../../harness/compare.ts";
import { renderHostNodes } from "../../harness/render.tsx";

type ViewWithLayoutAttribute = ViewProps & {
  readonly flexDirection?: FlexStyle["flexDirection"];
  readonly top?: FlexStyle["top"];
};

function HostWithLayoutAttribute(props: ViewWithLayoutAttribute) {
  return <View {...props} />;
}

describe("compareTrees", () => {
  it("reports a style that differs between the two sides", () => {
    const before = renderHostNodes(<Flex mt={3} />);
    const after = renderHostNodes(<Box lx={{ marginTop: "s12" }} />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "style", node: 0, key: "marginTop", before: 8, after: 12 },
    ]);
  });

  it("reports a different host structure", () => {
    const before = renderHostNodes(<Flex />);
    const after = renderHostNodes(
      <Box>
        <Box />
      </Box>,
    );
    expect(compareTrees(before, after)).toEqual([
      { kind: "structure", before: "0 View", after: "0 View, 0.0 View" },
    ]);
  });

  it("reports the same node count with different nesting", () => {
    const before = renderHostNodes(
      <Flex>
        <Flex mt={3} />
        <Flex />
      </Flex>,
    );
    const after = renderHostNodes(
      <Box>
        <Box lx={{ marginTop: "s12" }}>
          <Box />
        </Box>
      </Box>,
    );
    expect(before).toHaveLength(after.length);
    expect(compareTrees(before, after)).toEqual([
      {
        kind: "structure",
        before: "0 View, 0.0 View, 0.1 View",
        after: "0 View, 0.0 View, 0.0.0 View",
      },
    ]);
  });

  it("treats an identical transform array on both sides as no difference", () => {
    const before = renderHostNodes(<Box style={{ transform: [{ rotate: "45deg" }] }} />);
    const after = renderHostNodes(<Box style={{ transform: [{ rotate: "45deg" }] }} />);
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("reports a different transform array as one difference", () => {
    const before = renderHostNodes(<Box style={{ transform: [{ rotate: "45deg" }] }} />);
    const after = renderHostNodes(<Box style={{ transform: [{ rotate: "90deg" }] }} />);
    expect(compareTrees(before, after)).toEqual([
      {
        kind: "style",
        node: 0,
        key: "transform",
        before: [{ rotate: "45deg" }],
        after: [{ rotate: "90deg" }],
      },
    ]);
  });

  it("keeps a flex of 0 as a difference", () => {
    const before = renderHostNodes(<Flex flex={0} />);
    const after = renderHostNodes(<Box lx={{ flex: 0 }} />);
    expect(compareTrees(before, after)).not.toEqual([]);
  });

  it("treats a positive flex as identical on both sides", () => {
    const before = renderHostNodes(<Flex flex={2} />);
    const after = renderHostNodes(<Box lx={{ flex: 2 }} />);
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("reports a flex with an explicit flexBasis as a difference", () => {
    const before = renderHostNodes(<Flex flex={2} />);
    const after = renderHostNodes(<Box lx={{ flex: 2 }} style={{ flexBasis: 40 }} />);
    expect(compareTrees(before, after)).not.toEqual([]);
  });

  it("reports a flex with an explicit flexGrow as a difference", () => {
    const before = renderHostNodes(<Flex flex={1} />);
    const after = renderHostNodes(<Box lx={{ flex: 1 }} style={{ flexGrow: 3 }} />);
    expect(compareTrees(before, after)).not.toEqual([]);
  });

  it("reports an explicit zero flexShrink next to a negative flex as a difference", () => {
    const before = renderHostNodes(<Box style={{ flex: -1, width: 100 }} />);
    const after = renderHostNodes(<Box style={{ flex: -1, width: 100, flexShrink: 0 }} />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "style", node: 0, key: "flexShrink", before: undefined, after: 0 },
    ]);
  });

  it("reports a layout attribute passed to the host outside style as a difference", () => {
    const before = renderHostNodes(<HostWithLayoutAttribute flexDirection="row" style={{}} />);
    const after = renderHostNodes(<HostWithLayoutAttribute flexDirection="column" style={{}} />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "style", node: 0, key: "flexDirection", before: "row", after: undefined },
    ]);
  });

  it("treats a layout attribute equal to the same style on the other side as no difference", () => {
    const before = renderHostNodes(<HostWithLayoutAttribute flexDirection="row" />);
    const after = renderHostNodes(<View style={{ flexDirection: "row" }} />);
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("reports a layout attribute set after style, where the last key wins", () => {
    const before = renderHostNodes(<HostWithLayoutAttribute style={{ top: 4 }} top={2} />);
    const after = renderHostNodes(<View style={{ top: 4 }} />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "style", node: 0, key: "top", before: 2, after: 4 },
    ]);
  });

  it("lets style win over a layout attribute set before it", () => {
    const before = renderHostNodes(<HostWithLayoutAttribute top={2} style={{ top: 4 }} />);
    const after = renderHostNodes(<View style={{ top: 4 }} />);
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("reports a testID missing on one side as one difference", () => {
    const before = renderHostNodes(<Box testID="card" />);
    const after = renderHostNodes(<Box />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "prop", node: 0, key: "testID", before: "card", after: undefined },
    ]);
  });

  it("reports a different accessibilityLabel as one difference", () => {
    const before = renderHostNodes(<Box accessibilityLabel="open" />);
    const after = renderHostNodes(<Box accessibilityLabel="close" />);
    expect(compareTrees(before, after)).toEqual([
      { kind: "prop", node: 0, key: "accessibilityLabel", before: "open", after: "close" },
    ]);
  });

  it("matches function props by type only", () => {
    const before = renderHostNodes(<Box onLayout={() => undefined} />);
    const after = renderHostNodes(<Box onLayout={() => 1} />);
    expect(compareTrees(before, after)).toEqual([]);
  });

  it("reports a different text child as one difference", () => {
    const before = renderHostNodes(<Text>buy</Text>);
    const after = renderHostNodes(<Text>sell</Text>);
    expect(compareTrees(before, after)).toEqual([
      { kind: "text", node: 0, key: "0", before: "buy", after: "sell" },
    ]);
  });
});

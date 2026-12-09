import { describe, expect, it } from "@jest/globals";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { Flex } from "@ledgerhq/native-ui";
import { compareTrees } from "../../harness/compare.ts";
import { renderHostNodes } from "../../harness/render.tsx";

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
});

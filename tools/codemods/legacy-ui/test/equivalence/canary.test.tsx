import { describe, expect, it } from "@jest/globals";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { renderHostNodes } from "../../harness/render.tsx";

describe("Lumen RN", () => {
  it("resolves lx to a style on the host node", () => {
    const [host] = renderHostNodes(<Box lx={{ marginTop: "s8" }} />);
    expect(host.props).not.toHaveProperty("lx");
    expect(host.props.style).toBeDefined();
  });
});

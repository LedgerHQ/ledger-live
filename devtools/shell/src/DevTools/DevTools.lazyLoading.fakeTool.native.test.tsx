import { renderWithNavigation, screen, userEvent } from "jest/screens";
import { DevTools } from "./DevTools";
import { fakeToolEvaluations } from "../../jest/fakeToolEvaluations";
import { mockDevToolsConfig } from "../../jest/test-utils";

// A fake tool whose module records its own evaluation isolates the shell mechanism from the real tools.
jest.mock("@devtools/registry", () => {
  const actual = jest.requireActual("@devtools/registry");
  return {
    ...actual,
    tools: {
      "fake-lazy": {
        label: "Fake Lazy",
        owner: "platform",
        category: actual.Category.CONFIGURATION,
        loader: () => import("../../jest/fakeLazyTool"),
      },
    },
  };
});

const config = mockDevToolsConfig([{ id: "fake-lazy", config: {} }]);

describe("DevTools (native) — lazy loading of a fake tool", () => {
  it("does not import the tool module until the tool is opened", async () => {
    const user = userEvent.setup();
    renderWithNavigation(<DevTools config={config} />);
    await user.press(screen.getByRole("button", { name: "Configuration" }));
    expect(screen.getByRole("button", { name: "Fake Lazy" })).toBeOnTheScreen();
    expect(fakeToolEvaluations).toEqual([]);

    await user.press(screen.getByRole("button", { name: "Fake Lazy" }));

    expect(await screen.findByText("Fake lazy tool body")).toBeOnTheScreen();
    expect(fakeToolEvaluations).toEqual(["fakeLazyTool"]);
  });
});

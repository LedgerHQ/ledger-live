import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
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
        category: actual.Category.CONFIGURATION,
        loader: () => import("../../jest/fakeLazyTool"),
      },
    },
  };
});

const config = mockDevToolsConfig([{ id: "fake-lazy", config: {} }]);

describe("DevTools (web) — lazy loading of a fake tool", () => {
  it("does not import the tool module until the tool is opened", async () => {
    const user = userEvent.setup();
    render(<DevTools config={config} />);
    await user.type(screen.getByTestId("devtools-search"), "fake");
    expect(screen.getByRole("button", { name: /Fake Lazy/ })).toBeInTheDocument();
    expect(fakeToolEvaluations).toEqual([]);

    await user.click(screen.getByRole("button", { name: /Fake Lazy/ }));

    expect(await screen.findByText("Fake lazy tool body")).toBeVisible();
    expect(fakeToolEvaluations).toEqual(["fakeLazyTool"]);
  });
});

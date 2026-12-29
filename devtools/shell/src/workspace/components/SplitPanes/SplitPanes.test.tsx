import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { SplitPanes } from "./SplitPanes";

const layoutOf = () => screen.getByTestId("split-panes").dataset.layout;
const pane = (id: string) => ({ id, node: <p>{id}</p> });

function FilterPane({ label }: Readonly<{ label: string }>) {
  return <input aria-label={label} />;
}

const filterPanes = (ids: [string, string]) =>
  ids.map(id => ({ id, node: <FilterPane label={id} /> }));

describe("SplitPanes", () => {
  it("gives the main pane the whole area when there is no split", () => {
    render(<SplitPanes variant="large" panes={[pane("main")]} />);
    expect(layoutOf()).toBe("single");
    expect(screen.getByText("main")).toBeVisible();
    expect(screen.queryByTestId("split-panes-split")).not.toBeInTheDocument();
  });

  it("puts two panes side by side in the large variant", () => {
    render(<SplitPanes variant="large" panes={[pane("main"), pane("split")]} />);
    expect(layoutOf()).toBe("side-by-side");
    expect(screen.getByTestId("split-panes-main")).toHaveTextContent("main");
    expect(screen.getByTestId("split-panes-split")).toHaveTextContent("split");
  });

  it.each(["standard", "small"] as const)("stacks two panes in the %s variant", variant => {
    render(<SplitPanes variant={variant} panes={[pane("main"), pane("split")]} />);
    expect(layoutOf()).toBe("stacked");
  });

  it("keeps each pane's state when the panes swap slots", async () => {
    const { rerender } = render(
      <SplitPanes variant="large" panes={filterPanes(["env", "flags"])} />,
    );
    await userEvent.type(screen.getByLabelText("env"), "A4");
    await userEvent.type(screen.getByLabelText("flags"), "avatar");

    rerender(<SplitPanes variant="large" panes={filterPanes(["flags", "env"])} />);

    expect(screen.getByTestId("split-panes-main")).toContainElement(screen.getByLabelText("flags"));
    expect(screen.getByLabelText("env")).toHaveValue("A4");
    expect(screen.getByLabelText("flags")).toHaveValue("avatar");
  });
});

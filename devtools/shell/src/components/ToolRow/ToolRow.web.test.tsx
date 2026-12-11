import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { ToolRow } from "./ToolRow";
import { ToolKind } from "@devtools/registry";

describe("ToolRow", () => {
  it("renders the title", () => {
    render(<ToolRow title="Feature Flags" />);
    expect(screen.getByText("Feature Flags")).toBeInTheDocument();
  });

  it("renders the description when provided", () => {
    render(<ToolRow title="Feature Flags" description="Toggle feature flags" />);
    expect(screen.getByText("Toggle feature flags")).toBeInTheDocument();
  });

  it("renders the kind tag when provided", () => {
    render(<ToolRow title="Feature Flags" kind={ToolKind.API} />);
    expect(screen.getByText("api")).toBeInTheDocument();
  });

  it("calls onClick when clicked", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(<ToolRow title="Feature Flags" onClick={onClick} />);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

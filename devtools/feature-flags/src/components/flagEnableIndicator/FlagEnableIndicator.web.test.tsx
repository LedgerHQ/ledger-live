import { render, screen } from "@support/jest/devtools/web";
import { FlagEnableIndicator } from "./FlagEnableIndicator";

describe("FlagEnableIndicator", () => {
  it("renders 'On' when enabled", () => {
    render(<FlagEnableIndicator enabled={true} />);
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("renders 'Off' when disabled", () => {
    render(<FlagEnableIndicator enabled={false} />);
    expect(screen.getByText("Off")).toBeInTheDocument();
  });
});

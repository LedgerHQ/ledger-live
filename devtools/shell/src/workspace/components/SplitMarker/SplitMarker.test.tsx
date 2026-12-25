import { render, screen } from "@support/jest/devtools/web";
import { IN_SPLIT, SplitMarker } from "./SplitMarker";

describe("SplitMarker", () => {
  it("tells assistive technologies the tool is open in split", () => {
    render(<SplitMarker />);
    expect(screen.getByText(IN_SPLIT)).toBeInTheDocument();
  });

  it("draws a dot hidden from assistive technologies", () => {
    const { container } = render(<SplitMarker />);
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});

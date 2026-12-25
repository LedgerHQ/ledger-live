import { render, screen } from "@support/jest/devtools/native";
import { FilterFlagControl } from "./FilterFlagControl";

describe("FilterFlagControl (native)", () => {
  it("exposes the All, On, Off and Overridden filters", () => {
    render(<FilterFlagControl filter="all" setFilter={jest.fn()} />);
    expect(screen.getByText("All")).toBeOnTheScreen();
    expect(screen.getByText("On")).toBeOnTheScreen();
    expect(screen.getByText("Off")).toBeOnTheScreen();
    expect(screen.getByText("Overridden")).toBeOnTheScreen();
  });
});

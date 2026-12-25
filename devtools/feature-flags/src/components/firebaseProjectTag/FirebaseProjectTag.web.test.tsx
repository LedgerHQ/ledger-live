import { render, screen } from "@support/jest/devtools/web";
import { FirebaseProjectTag } from "./FirebaseProjectTag";

describe("FirebaseProjectTag", () => {
  it("shows the label and the project", () => {
    render(<FirebaseProjectTag project="ledger-live-staging" />);
    expect(screen.getByText("Firebase project")).toBeVisible();
    expect(screen.getByText("ledger-live-staging")).toBeVisible();
  });

  it("renders nothing without a project", () => {
    const { container } = render(<FirebaseProjectTag />);
    expect(container).toBeEmptyDOMElement();
  });
});

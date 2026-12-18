import { render, screen } from "@testing-library/react";
import { WorkspaceLayout } from "./WorkspaceLayout";

test("renders the workspace layout placeholder", () => {
  render(<WorkspaceLayout />);
  expect(screen.getByTestId("workspace-layout")).toBeInTheDocument();
});

import { screen } from "@tests/test-renderer";

export function getNavBarTitles() {
  return screen.getAllByTestId("navigation-header-title").map(title => title.props.children);
}

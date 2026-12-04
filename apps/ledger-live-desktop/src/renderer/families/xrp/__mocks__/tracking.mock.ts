import { trackPage } from "@shared/analytics";

export function getTrackedScreens() {
  return jest.mocked(trackPage).mock.calls.map(([page]) => `${page.category} ${page.name}`);
}

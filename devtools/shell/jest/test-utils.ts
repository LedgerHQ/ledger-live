import type { DevToolsConfig } from "@devtools/registry";

// Test-only escape hatch: DevToolsConfig is a strict discriminated union over
// real registered tool IDs. Tests that mock the registry with fake IDs need
// to bypass that typing.
export const mockDevToolsConfig = (items: Array<{ id: string; config: unknown }>): DevToolsConfig =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  items as unknown as DevToolsConfig;

const originalMatchMedia = window.matchMedia;

/** Makes `window.matchMedia` answer the `min-width` queries as a window `width` px wide would. */
export const mockViewportWidth = (width: number) => {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: width >= Number(/min-width: (\d+)px/.exec(query)?.[1]),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
};

export const restoreViewport = () => {
  window.matchMedia = originalMatchMedia;
};

/** Worker capabilities with the custom ones the platform configs always set, for unit tests. */
export const testCapabilities = (
  overrides: Partial<WebdriverIO.Capabilities> = {},
): WebdriverIO.Capabilities => ({
  "custom:capa": { websocketPort: 0, wsToken: "" },
  "custom:state": { switchedWebview: undefined },
  ...overrides,
});

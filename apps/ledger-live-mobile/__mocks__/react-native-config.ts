// Mirror runtime: env vars are strings when set. DETOX undefined = disabled (use "1" in Detox test env).
// Use undefined so (1) DETOX_ENABLED stays false and (2) truthiness checks (Config.DETOX) are falsy in unit tests.
// MOCK: false so isDatadogEnabled can be true in tests when token fields are set.
export default {
  DEVICE_PROXY_URL: null,
  ANALYTICS_TOKEN: "test-token",
  ANALYTICS_LOGS: "false",
  DATADOG_CLIENT_TOKEN_VAR: "DATADOG_CLIENT_TOKEN_VAR",
  DATADOG_APPLICATION_ID_VAR: "DATADOG_APPLICATION_ID_VAR",
  DD_CLIENT_TOKEN: "DD_CLIENT_TOKEN",
  DD_APP_ID: "DD_APP_ID",
  // Tests run against production's Earn backend, as the build's `.env` file would configure.
  EARN_API_BASE_URL: "https://earn.api.live.ledger.com",
  MOCK: false,
  DETOX: undefined,
  E2E: undefined,
};

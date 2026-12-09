import { getEarnApiBaseUrl } from "./earnService";

describe("getEarnApiBaseUrl", () => {
  it("is off when the build configures nothing", () => {
    const configured = process.env.EARN_API_BASE_URL;
    delete process.env.EARN_API_BASE_URL;
    try {
      expect(getEarnApiBaseUrl()).toBe("");
    } finally {
      if (configured !== undefined) process.env.EARN_API_BASE_URL = configured;
    }
  });

  it("reads the url of the build's env file by default", () => {
    const configured = process.env.EARN_API_BASE_URL;
    process.env.EARN_API_BASE_URL = " https://earn.config.example ";
    try {
      expect(getEarnApiBaseUrl()).toBe("https://earn.config.example");
    } finally {
      if (configured === undefined) delete process.env.EARN_API_BASE_URL;
      else process.env.EARN_API_BASE_URL = configured;
    }
  });

  it("returns the configured url, trimmed", () => {
    expect(getEarnApiBaseUrl(" https://global.api.stg.ledger-test.com/earn ")).toBe(
      "https://global.api.stg.ledger-test.com/earn",
    );
  });

  it("is off when the configured url is empty", () => {
    expect(getEarnApiBaseUrl("")).toBe("");
    expect(getEarnApiBaseUrl("  ")).toBe("");
  });
});

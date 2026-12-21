import { buildFeedbackFormUrl, type FeedbackFormContext } from "./buildFeedbackFormUrl";

const TYPEFORM_URL = "https://form.typeform.com/to/abc123";

const context: FeedbackFormContext = {
  appVersion: "2.140.0",
  language: "fr",
  platformOs: "darwin",
  platformVersion: "24.1.0",
  modelId: "stax",
  firmwareVersion: "1.6.1",
  equipmentId: "equipment-1",
};

function parse(url: string | null): URL {
  if (url === null) throw new Error("expected a URL");
  return new URL(url);
}

describe("buildFeedbackFormUrl", () => {
  it("puts the app version in the hash", () => {
    const url = parse(buildFeedbackFormUrl(TYPEFORM_URL, context));

    expect(url.hash).toBe("#app_version=2.140.0");
  });

  it("replaces the hash of the configured URL", () => {
    const url = parse(buildFeedbackFormUrl(`${TYPEFORM_URL}#existing=1`, context));

    expect(url.hash).toBe("#app_version=2.140.0");
  });

  it("sets the context in the query", () => {
    const url = parse(buildFeedbackFormUrl(TYPEFORM_URL, context));

    expect(Object.fromEntries(url.searchParams)).toEqual({
      app_language: "fr",
      platform_os: "darwin",
      platform_version: "24.1.0",
      model_id: "stax",
      firmware_version: "1.6.1",
      equipment_id: "equipment-1",
    });
  });

  it("keeps the origin and the path of the configured URL", () => {
    const url = parse(buildFeedbackFormUrl(TYPEFORM_URL, context));

    expect(url.origin + url.pathname).toBe(TYPEFORM_URL);
  });

  it("keeps the query params of the configured URL", () => {
    const url = parse(buildFeedbackFormUrl(`${TYPEFORM_URL}?source=ledger`, context));

    expect(url.searchParams.get("source")).toBe("ledger");
    expect(url.searchParams.get("platform_os")).toBe("darwin");
  });

  it("leaves equipment_id out when there is none", () => {
    const url = parse(buildFeedbackFormUrl(TYPEFORM_URL, { ...context, equipmentId: null }));

    expect(url.searchParams.has("equipment_id")).toBe(false);
  });

  it("sends empty device params when no device was ever connected", () => {
    const url = parse(
      buildFeedbackFormUrl(TYPEFORM_URL, {
        ...context,
        modelId: undefined,
        firmwareVersion: undefined,
      }),
    );

    expect(url.searchParams.get("model_id")).toBe("");
    expect(url.searchParams.get("firmware_version")).toBe("");
  });

  it("adds the extra params", () => {
    const url = parse(
      buildFeedbackFormUrl(TYPEFORM_URL, context, { notifications_allowed: "true" }),
    );

    expect(url.searchParams.get("notifications_allowed")).toBe("true");
  });

  it("encodes the values", () => {
    const url = parse(
      buildFeedbackFormUrl(TYPEFORM_URL, { ...context, platformVersion: "10 & 11" }),
    );

    expect(url.searchParams.get("platform_version")).toBe("10 & 11");
  });

  it.each([undefined, null, ""])("returns null when the URL is %p", baseUrl => {
    expect(buildFeedbackFormUrl(baseUrl, context)).toBeNull();
  });

  it("returns null when the URL is invalid", () => {
    expect(buildFeedbackFormUrl("not a url", context)).toBeNull();
  });
});

import { mockSettingsTheme } from "./schema.mock";
import { settingsThemeSchema } from "./schema";

describe("settingsThemeSchema", () => {
  it.each(["system", "light", "dark"] as const)("accepts the %s theme", theme => {
    const settings = mockSettingsTheme({ theme, osTheme: "light" });

    expect(settingsThemeSchema.parse(settings)).toEqual({ theme, osTheme: "light" });
  });

  it("accepts an operating system theme that is not known", () => {
    expect(settingsThemeSchema.safeParse({ theme: "dark", osTheme: null }).success).toBe(true);
  });

  it.each([
    ["an unknown theme", { theme: "blue", osTheme: null }],
    ["a system theme that is not light or dark", { theme: "dark", osTheme: "system" }],
    ["a missing theme", { osTheme: null }],
    ["a missing operating system theme", { theme: "dark" }],
  ])("rejects %s", (_name, settings) => {
    expect(settingsThemeSchema.safeParse(settings).success).toBe(false);
  });
});

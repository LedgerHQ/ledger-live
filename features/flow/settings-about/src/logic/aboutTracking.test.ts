import { track } from "@shared/analytics";
import { trackAboutRowSelect } from "./aboutTracking";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

beforeEach(() => jest.mocked(track).mockClear());

describe("trackAboutRowSelect", () => {
  it.each([
    ["terms", "terms and conditions"],
    ["feedback", "give us feedback"],
    ["x", "follow us on x"],
    ["github", "review our github"],
  ] as const)("sends button_clicked for the %s row", (rowId, button) => {
    trackAboutRowSelect(rowId);

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button, page: "Page Settings About" }],
    ]);
  });

  it.each(["version", "rate", "instagram"] as const)("sends nothing for the %s row", rowId => {
    trackAboutRowSelect(rowId);

    expect(track).not.toHaveBeenCalled();
  });
});

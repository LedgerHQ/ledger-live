import { renderHook } from "@testing-library/react";
import { createFakeDebugPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import type { DebugSectionId } from "../../model/debugCatalog";
import { useDebugSectionMenuViewModel } from "./useDebugSectionMenuViewModel";

function renderSectionMenu(section: DebugSectionId) {
  const { port, open } = createFakeDebugPort();
  const { result } = renderHook(
    () => useDebugSectionMenuViewModel({ section, platform: "mobile", port }),
    { wrapper: I18nWrapper },
  );
  return { viewModel: result.current, open };
}

const tagOf = (section: DebugSectionId, entryId: string) =>
  renderSectionMenu(section).viewModel.rows.find(({ id }) => id === entryId)?.tag;

describe("useDebugSectionMenuViewModel", () => {
  it("marks the destructive tools with a warning tag", () => {
    expect(tagOf("generators", "mockAccounts")).toEqual({
      label: "Destructive",
      appearance: "warning",
    });
  });

  it("leaves the other tools untagged", () => {
    expect(tagOf("debugging", "logs")).toBeUndefined();
  });

  it("goes back to the hub from the header", () => {
    const { viewModel, open } = renderSectionMenu("debugging");

    viewModel.header?.onBack();

    expect(open).toHaveBeenCalledWith({ kind: "hub" });
  });
});

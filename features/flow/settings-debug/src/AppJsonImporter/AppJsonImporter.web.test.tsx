import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nWrapper } from "../__tests__/i18nWrapper";
import { AppJsonImporter } from "./AppJsonImporter";

const renderImporter = (importAppJson: jest.Mock) =>
  render(
    <I18nWrapper>
      <AppJsonImporter importAppJson={importAppJson} testID="app-json" />
    </I18nWrapper>,
  );

describe("AppJsonImporter on desktop", () => {
  const file = new File(["{}"], "app.json", { type: "application/json" });
  Object.defineProperty(file, "text", { value: () => Promise.resolve("{}") });

  it("shows the title and description", () => {
    renderImporter(jest.fn());
    expect(screen.getByText("Load app.json")).toBeInTheDocument();
    expect(
      screen.getByText("Select an app.json file to import accounts and settings"),
    ).toBeInTheDocument();
  });

  it("imports the text of the selected file and shows the result", async () => {
    const importAppJson = jest.fn().mockResolvedValue({ importedCount: 2, failedCount: 1 });
    renderImporter(importAppJson);

    await userEvent.upload(screen.getByTestId("app-json-input"), file);

    await waitFor(() => expect(importAppJson).toHaveBeenCalledWith("{}"));
    expect(await screen.findByText(/Imported 2 accounts successfully\./)).toBeInTheDocument();
    expect(screen.getByText(/1 account could not be loaded\./)).toBeInTheDocument();
  });

  it("shows the error when the import fails", async () => {
    renderImporter(jest.fn().mockRejectedValue(new Error("boom")));

    await userEvent.upload(screen.getByTestId("app-json-input"), file);

    expect(await screen.findByText("Import failed: boom")).toBeInTheDocument();
  });
});

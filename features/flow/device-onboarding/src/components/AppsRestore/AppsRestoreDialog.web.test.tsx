import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppsRestoreDialog } from "./AppsRestoreDialog";
import type { AppsRestoreDialogProps } from "./types";
import { I18nTestProvider } from "@shared/i18n/testing";
import { englishCopy } from "../../__tests__/englishCopy";

function renderWithI18n(ui: React.ReactElement) {
  return render(
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>{ui}</I18nTestProvider>,
  );
}

function renderDialog(overrides: Partial<AppsRestoreDialogProps> = {}) {
  const props: AppsRestoreDialogProps = {
    isOpen: true,
    suspended: false,
    productName: "Ledger Flex",
    apps: [],
    isLocked: false,
    error: null,
    onRetry: jest.fn(),
    ...overrides,
  };
  renderWithI18n(<AppsRestoreDialog {...props} />);
  return props;
}

describe("AppsRestoreDialog", () => {
  it("lists each app with the state it is in", () => {
    renderDialog({
      apps: [
        { name: "Bitcoin", state: "done" },
        { name: "Ethereum", state: "installing" },
        { name: "Solana", state: "waiting" },
      ],
    });

    const list = screen.getByTestId("apps-restore-list");
    const items = within(list).getAllByRole("listitem");
    expect(items.map(item => item.getAttribute("data-state"))).toEqual([
      "done",
      "installing",
      "waiting",
    ]);
    expect(within(list).getByText("Bitcoin app")).toBeVisible();
  });

  it("shows the state of each app as text, not only as a data attribute", () => {
    renderDialog({
      apps: [
        { name: "Bitcoin", state: "done" },
        { name: "Ethereum", state: "installing" },
        { name: "Solana", state: "waiting" },
      ],
    });

    const list = within(screen.getByTestId("apps-restore-list"));
    const [bitcoin, ethereum, solana] = list.getAllByRole("listitem");
    expect(within(bitcoin).getByText("Installed")).toBeVisible();
    expect(within(ethereum).getByText("Installing...")).toBeVisible();
    expect(within(solana).getByText("Queued")).toBeVisible();
  });

  it("notes the apps the device cannot restore as skipped", () => {
    renderDialog({ apps: [{ name: "Dogecoin", state: "skipped" }] });

    const item = within(screen.getByTestId("apps-restore-list")).getByRole("listitem");
    expect(item).toHaveAttribute("data-state", "skipped");
    expect(item.querySelector("span.body-3")).toBeVisible();
  });

  it("asks the user to allow the manager on the device while it is locked, and retries from there", () => {
    const { onRetry } = renderDialog({ isLocked: true });

    expect(screen.queryByTestId("apps-restore-list")).toBeNull();
    fireEvent.click(screen.getByRole("button"));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers to leave a locked restore when the user may leave", () => {
    const onCancel = jest.fn();
    const { onRetry } = renderDialog({ isLocked: true, onCancel });

    expect(screen.getAllByRole("button")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button")[1]);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("offers only to retry a failed restore when the user may not leave", () => {
    const { onRetry } = renderDialog({ error: new Error("restore failed"), onCancel: undefined });

    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers to cancel a failed listing when the user may leave", () => {
    const onCancel = jest.fn();
    renderDialog({ error: new Error("listing failed"), onCancel });

    expect(screen.getAllByRole("button")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button")[1]);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("stays hidden while the allow manager dialog is up for the same device", () => {
    renderDialog({ suspended: true });

    expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
  });

  it("shows nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
  });
});

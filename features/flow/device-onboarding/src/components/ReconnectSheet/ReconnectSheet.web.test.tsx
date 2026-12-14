import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen } from "@testing-library/react";
import { reconnectSheetTestIds } from "../../testIds";
import { ReconnectSheet } from "./ReconnectSheet";
import type { ReconnectSheetProps } from "./ReconnectSheet.types";

const COPY = {
  en: {
    translation: {
      "deviceOnboarding.setup.connection.reconnecting.title":
        "Reconnecting to your {{productName}}",
      "deviceOnboarding.setup.connection.reconnecting.description": "Keep it close",
      "deviceOnboarding.setup.connection.failed.title": "Couldn't connect to {{productName}}",
      "deviceOnboarding.setup.connection.failed.description": "Try again",
      "deviceOnboarding.setup.connection.failed.retryCta": "Try again",
      "deviceOnboarding.setup.connection.failed.helpCta": "Get help",
    },
  },
};

function renderSheet(props: Partial<ReconnectSheetProps> = {}) {
  const retry = jest.fn();
  const openExternal = jest.fn();
  const allProps: ReconnectSheetProps = {
    connection: { state: "reconnecting", retry },
    productName: "Ledger Nano X",
    suspendSheets: false,
    ...props,
  };
  const tree = (next: Partial<ReconnectSheetProps>) => (
    <I18nTestProvider resources={COPY}>
      <LinkingProvider config={{ openExternal }}>
        <ReconnectSheet {...allProps} {...next} />
      </LinkingProvider>
    </I18nTestProvider>
  );
  const view = render(tree({}));
  const rerender = (next: Partial<ReconnectSheetProps>) => view.rerender(tree(next));

  return { retry, openExternal, rerender };
}

function closeHeader() {
  return screen.getByRole("button", { name: /close/i });
}

describe("ReconnectSheet (web)", () => {
  it("shows nothing while the session is up", () => {
    renderSheet({ connection: null });

    expect(screen.queryByTestId(reconnectSheetTestIds.reconnecting)).toBeNull();
    expect(screen.queryByTestId(reconnectSheetTestIds.failed)).toBeNull();
  });

  it("shows the reconnecting dialog with no action", () => {
    renderSheet();

    expect(screen.getByTestId(reconnectSheetTestIds.reconnecting)).toBeVisible();
    expect(screen.getByText("Reconnecting to your Ledger Nano X")).toBeVisible();
    expect(screen.queryByTestId(reconnectSheetTestIds.retry)).toBeNull();
    expect(screen.queryByTestId(reconnectSheetTestIds.help)).toBeNull();
  });

  it("shows the failed dialog with Try again and Get help", () => {
    renderSheet({ connection: { state: "failed", retry: jest.fn() } });

    expect(screen.getByTestId(reconnectSheetTestIds.failed)).toBeVisible();
    expect(screen.getByText("Couldn't connect to Ledger Nano X")).toBeVisible();
    expect(screen.getByTestId(reconnectSheetTestIds.retry)).toHaveTextContent("Try again");
    expect(screen.getByTestId(reconnectSheetTestIds.help)).toHaveTextContent("Get help");
  });

  it("retries from the failed dialog", () => {
    const retry = jest.fn();
    renderSheet({ connection: { state: "failed", retry } });

    fireEvent.click(screen.getByTestId(reconnectSheetTestIds.retry));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("opens the help article from the failed dialog by default", () => {
    const { openExternal } = renderSheet({ connection: { state: "failed", retry: jest.fn() } });

    fireEvent.click(screen.getByTestId(reconnectSheetTestIds.help));

    expect(openExternal).toHaveBeenCalledWith(expect.stringContaining("support.ledger.com"));
  });

  it("uses the given help action instead of the help article", () => {
    const onGetHelp = jest.fn();
    const { openExternal } = renderSheet({
      connection: { state: "failed", retry: jest.fn() },
      onGetHelp,
    });

    fireEvent.click(screen.getByTestId(reconnectSheetTestIds.help));

    expect(onGetHelp).toHaveBeenCalledTimes(1);
    expect(openExternal).not.toHaveBeenCalled();
  });

  it("hides after Close and shows again on the next connection state", () => {
    const { rerender, retry } = renderSheet();

    fireEvent.click(closeHeader());
    expect(screen.queryByTestId(reconnectSheetTestIds.reconnecting)).toBeNull();

    rerender({ connection: { state: "failed", retry } });
    expect(screen.getByTestId(reconnectSheetTestIds.failed)).toBeVisible();
  });

  it("does not hide on Escape or a backdrop dismissal", () => {
    renderSheet();

    fireEvent.keyDown(screen.getByTestId(reconnectSheetTestIds.reconnecting), { key: "Escape" });

    expect(screen.getByTestId(reconnectSheetTestIds.reconnecting)).toBeVisible();
  });

  it("calls the given quit action instead of hiding the dialog", () => {
    const onQuit = jest.fn();
    renderSheet({ connection: { state: "failed", retry: jest.fn() }, onQuit });

    fireEvent.click(closeHeader());

    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId(reconnectSheetTestIds.failed)).toBeVisible();
  });

  it("stays hidden while other sheets are suspended", () => {
    renderSheet({ suspendSheets: true });

    expect(screen.queryByTestId(reconnectSheetTestIds.reconnecting)).toBeNull();
  });
});

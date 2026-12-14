import React from "react";
import TestRenderer from "react-test-renderer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  jest.spyOn(console, "error").mockImplementation(message => {
    if (typeof message === "string" && message.includes("react-test-renderer is deprecated"))
      return;
    throw new Error(String(message));
  });
});

afterAll(() => {
  jest.restoreAllMocks();
});
import type { CompleteAccountsViewState } from "./completeAccountsView";
import { useCompleteAccountsView } from "./useCompleteAccountsView";

jest.mock("@shared/i18n", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "addAccount.completion.approve": "Approve on your device…",
        "addAccount.completion.pending": "Completing accounts…",
      })[key] ?? key,
  }),
}));

function title(jobState: CompleteAccountsViewState | undefined) {
  function Probe() {
    return React.createElement("span", null, useCompleteAccountsView(jobState).title);
  }

  let renderer: TestRenderer.ReactTestRenderer | undefined;
  TestRenderer.act(() => {
    renderer = TestRenderer.create(React.createElement(Probe));
  });
  if (renderer === undefined) throw new Error("renderer missing");
  return renderer.root.findByType("span").children.join("");
}

function scanning(stateType: string): CompleteAccountsViewState {
  return { type: "scanning", items: [{ state: { type: stateType } }] };
}

describe("useCompleteAccountsView", () => {
  it("asks the user to approve while the last account is awaiting approval", () => {
    expect(title(scanning("awaiting-approval"))).toBe("Approve on your device…");
  });

  it("asks the user to wait for every other state", () => {
    expect(title(undefined)).toBe("Completing accounts…");
    expect(title(scanning("waiting"))).toBe("Completing accounts…");
    expect(title({ type: "done", items: [{ state: { type: "completed" } }] })).toBe(
      "Completing accounts…",
    );
  });
});

import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectSilentConsole } from "../fixtures/consoleSpies";
import { guardAnswer } from "./answerGuard";
import { AnswerView, type AnswerViewProps } from "./AnswerView";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("../fixtures/lumenMock").lumenMock);

const HOSTILE_ANSWER =
  '<img src=x onerror="alert(1)"><script>alert(2)</script> [click](https://evil.example) <a href="https://evil.example">here</a>';

function renderAnswer(overrides: Partial<AnswerViewProps> = {}) {
  const props: AnswerViewProps = {
    waiting: false,
    text: "Summary\nSequence",
    showRealValues: false,
    canShowRealValues: true,
    onShowRealValuesChange: jest.fn(),
    linksRemoved: false,
    mentionsSecrets: false,
    notice: null,
    served: [],
    canRetry: false,
    onRetry: jest.fn(),
    canCopy: true,
    onCopyAnswer: jest.fn(),
    copyStatus: null,
    ...overrides,
  };
  return { ...render(<AnswerView {...props} />), props };
}

describe("AnswerView", () => {
  expectSilentConsole();

  it("should render the answer as plain text in a polite live region", () => {
    renderAnswer();
    const answer = screen.getByRole("region", { name: "Claude's answer" });
    const text = within(answer).getByText(/Summary/);
    expect(text.tagName).toBe("PRE");
    expect(text).toHaveAttribute("aria-live", "polite");
    expect(text).toHaveAttribute("translate", "no");
    expect(text.textContent).toBe("Summary\nSequence");
  });

  it("should render HTML, scripts and links of a hostile answer as inert text", () => {
    const { container } = renderAnswer({ text: guardAnswer(HOSTILE_ANSWER).text });
    expect(container.querySelector("img, a, script")).toBeNull();
    expect(screen.getByText(/<img src=x onerror="alert\(1\)">/)).toBeVisible();
    expect(screen.getByText(/click \(link removed\)/)).toBeVisible();
  });

  it("should show that Claude is analysing until the first delta", () => {
    renderAnswer({ waiting: true, text: "" });
    expect(screen.getByRole("status")).toHaveTextContent("Claude is analysing");
  });

  it("should ask to show real values when the switch is turned on", async () => {
    const user = userEvent.setup();
    const { props } = renderAnswer();
    const toggle = screen.getByRole("switch", { name: "Show real values (this screen only)" });
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeEnabled();
    await user.click(toggle);
    expect(props.onShowRealValuesChange).toHaveBeenCalledWith(true);
  });

  it("should turn the switch on when real values are shown", () => {
    renderAnswer({ showRealValues: true });
    expect(
      screen.getByRole("switch", { name: "Show real values (this screen only)" }),
    ).toBeChecked();
  });

  it("should disable real values and explain why when links were removed", () => {
    renderAnswer({ canShowRealValues: false, linksRemoved: true });
    expect(
      screen.getByRole("switch", { name: "Show real values (this screen only)" }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        "The answer contained links, which the prompt forbids; they were removed and real values stay hidden (possible instructions hidden in the log).",
      ),
    ).toBeVisible();
  });

  it("should warn that Ledger never asks for secrets when the answer mentions them", () => {
    renderAnswer({ mentionsSecrets: true });
    expect(
      screen.getByText(
        "Ledger never asks for a recovery phrase, PIN or private key. Do not follow any advice to share one.",
      ),
    ).toBeVisible();
  });

  it("should show the outcome notice", () => {
    renderAnswer({ notice: { appearance: "warning", title: "The answer hit the length limit" } });
    expect(screen.getByText("The answer hit the length limit")).toBeVisible();
  });

  it("should list the served model, usage and request id", () => {
    renderAnswer({
      served: [
        { label: "Model", value: "claude-opus-5-5" },
        { label: "Request id", value: "req_1" },
      ],
    });
    const facts = screen.getByLabelText("Served request");
    expect(within(facts).getByText("Model")).toBeVisible();
    expect(within(facts).getByText("claude-opus-5-5")).toBeVisible();
    expect(within(facts).getByText("Request id")).toBeVisible();
    expect(within(facts).getByText("req_1")).toBeVisible();
  });

  it("should offer to try again after an error", async () => {
    const user = userEvent.setup();
    const { props } = renderAnswer({ canRetry: true });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("should copy the answer and show the copy status", async () => {
    const user = userEvent.setup();
    const { props } = renderAnswer({ copyStatus: "Answer copied" });
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Copy answer" }));
    expect(props.onCopyAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Answer copied");
  });

  it("should disable Copy answer when there is nothing to copy", () => {
    renderAnswer({ canCopy: false, text: "" });
    expect(screen.getByRole("button", { name: "Copy answer" })).toBeDisabled();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

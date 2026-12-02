import React, { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectSilentConsole } from "../fixtures/consoleSpies";
import { ApiKeyField, type ApiKeyFieldProps } from "./ApiKeyField";

jest.mock("@ledgerhq/lumen-ui-react", () => jest.requireActual("../fixtures/lumenMock").lumenMock);

const KEY = `sk-ant-api03-${"k".repeat(40)}`;
const NO_KEY = { hasKey: false, masked: null, remembered: false, expiresAt: null } as const;
const WARNING =
  "Your key is sent only to api.anthropic.com, and only when you press Send. While it is here, any script on live.ledger.tools can read it: this site has no Content-Security-Policy, and browser extensions can read it too. The browser's network panel and HAR exports show it in the Authorization header. If you tick Remember, the browser writes it to this profile's session storage, which survives reloads and session restore and is copied into tabs opened from this one, until it expires or you press Clear key. Use a dedicated key with a low workspace spend limit, revoke it when you are done, or use Copy redacted prompt, which needs no key.";

function renderField(overrides: Partial<ApiKeyFieldProps> = {}) {
  const props: ApiKeyFieldProps = {
    snapshot: NO_KEY,
    scope: "(memory, this page)",
    remember: false,
    onRememberChange: jest.fn(),
    error: null,
    onTypedChange: jest.fn(),
    inputRef: createRef<HTMLInputElement>(),
    onClearKey: jest.fn(),
    ...overrides,
  };
  return { ...render(<ApiKeyField {...props} />), props };
}

describe("ApiKeyField", () => {
  expectSilentConsole();

  it("should render a password input that password managers are told to ignore", () => {
    renderField();
    const input = screen.getByLabelText("Anthropic API key");
    expect(input).toBeVisible();
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("data-1p-ignore", "true");
    expect(input).toHaveAttribute("data-lpignore", "true");
    expect(input).toHaveAttribute("data-bwignore", "true");
    expect(input).toHaveAttribute("data-form-type", "other");
    expect(input.closest("form")).toBeNull();
  });

  it("should tell whether something is typed and expose the input to the parent", async () => {
    const user = userEvent.setup();
    const inputRef = createRef<HTMLInputElement>();
    const { props } = renderField({ inputRef });
    const input = screen.getByLabelText("Anthropic API key");
    await user.type(input, "ab");
    expect(inputRef.current).toBe(input);
    expect(inputRef.current?.value).toBe("ab");
    expect(props.onTypedChange).toHaveBeenLastCalledWith(true);
    await user.clear(input);
    expect(props.onTypedChange).toHaveBeenLastCalledWith(false);
  });

  it("should not offer a Use key button", () => {
    renderField();
    expect(screen.queryByRole("button", { name: "Use key" })).toBeNull();
  });

  it("should ask to remember the key when the checkbox is ticked", async () => {
    const user = userEvent.setup();
    const { props } = renderField();
    const remember = screen.getByRole("checkbox", {
      name: "Remember in this tab for 2 hours (sessionStorage)",
    });
    expect(remember).not.toBeChecked();
    await user.click(remember);
    expect(props.onRememberChange).toHaveBeenCalledWith(true);
  });

  it("should tick the checkbox when the key is to be remembered", () => {
    renderField({ remember: true });
    expect(
      screen.getByRole("checkbox", { name: "Remember in this tab for 2 hours (sessionStorage)" }),
    ).toBeChecked();
  });

  it("should flag the input and describe the error when the key was refused", () => {
    renderField({ error: "Admin API keys are refused: use a regular API key with a spend limit" });
    const input = screen.getByLabelText("Anthropic API key");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(
      "Admin API keys are refused: use a regular API key with a spend limit",
    );
  });

  it("should show the masked key, its scope and Clear key when a key is set", async () => {
    const user = userEvent.setup();
    const { props } = renderField({
      snapshot: { hasKey: true, masked: "sk-ant-ap…", remembered: false, expiresAt: null },
    });
    expect(screen.getByText("sk-ant-ap…")).toBeVisible();
    expect(screen.getByText("(memory, this page)")).toBeVisible();
    expect(screen.queryByLabelText("Anthropic API key")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Clear key" }));
    expect(props.onClearKey).toHaveBeenCalledTimes(1);
  });

  it("should warn about where the key goes and who can read it", () => {
    renderField();
    expect(screen.getByText("Your own Anthropic API key")).toBeVisible();
    expect(screen.getByText(WARNING)).toBeVisible();
  });

  it("should never render the typed key as text", async () => {
    const user = userEvent.setup();
    const { container } = renderField();
    await user.type(screen.getByLabelText("Anthropic API key"), KEY);
    expect(container.textContent).not.toContain(KEY);
  });
});

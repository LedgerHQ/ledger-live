import { render, screen } from "@support/jest/devtools/web";
import { KEYBINDINGS } from "../../keybindings";
import { KbdHint } from "./KbdHint";

const onPlatform = (platform: string) =>
  jest.spyOn(window.navigator, "platform", "get").mockReturnValue(platform);

afterEach(() => jest.restoreAllMocks());

describe("KbdHint", () => {
  it("shows ⌘K on macOS", () => {
    onPlatform("MacIntel");
    render(<KbdHint binding={KEYBINDINGS.openSearch} />);
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });

  it.each(["Win32", "Linux x86_64"])("shows Ctrl K on %s", platform => {
    onPlatform(platform);
    render(<KbdHint binding={KEYBINDINGS.openSearch} />);
    expect(screen.getByText("Ctrl K")).toBeInTheDocument();
  });

  it("follows the binding it is given", () => {
    onPlatform("MacIntel");
    render(<KbdHint binding={KEYBINDINGS.openSelectedResultInSplit} />);
    expect(screen.getByText("⇧↵")).toBeInTheDocument();
  });

  it("is hidden from screen readers", () => {
    render(<KbdHint binding={KEYBINDINGS.openSearch} />);
    expect(screen.getByTestId("kbd-hint")).toHaveAttribute("aria-hidden", "true");
  });
});

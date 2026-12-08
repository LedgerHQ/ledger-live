import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { DevTools } from "./DevTools";
import { STORAGE_KEY, deserialize } from "../utils/devToolsStorageUtils";
import { resetSessionToolLayout } from "../hooks/useSessionToolLayout";
import { mockDevToolsConfig } from "../../jest/test-utils";

jest.mock("@devtools/registry", () => {
  const actual = jest.requireActual("@devtools/registry");
  const { createElement } = jest.requireActual("react");
  const makeMockTool = (label: string, category = actual.Category.CONFIGURATION) => ({
    label,
    category,
    loader: () => Promise.resolve({ default: () => createElement("p", null, `${label} body`) }),
  });
  return {
    ...actual,
    tools: {
      "tool-a": makeMockTool("Tool A"),
      "tool-b": makeMockTool("Tool B"),
      "tool-c": makeMockTool("Tool C", actual.Category.DEBUGGING),
    },
  };
});

const config = mockDevToolsConfig([
  { id: "tool-a", config: {} },
  { id: "tool-b", config: {} },
]);

const twoCategoriesConfig = mockDevToolsConfig([
  { id: "tool-a", config: {} },
  { id: "tool-c", config: {} },
]);

beforeEach(() => {
  localStorage.clear();
  resetSessionToolLayout();
});

describe("DevTools (web)", () => {
  it("counts every tool in the search placeholder", () => {
    render(<DevTools config={twoCategoriesConfig} />);
    expect(screen.getByPlaceholderText("Search 2 tools")).toBeInTheDocument();
  });

  it("drops the header above the tool list when the host hides it", () => {
    render(<DevTools config={config} hidesHeader />);
    expect(screen.queryByRole("heading", { name: "DevTools" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tool A/ })).toBeInTheDocument();
  });

  it("lists the tools of the category picked in the segmented control", async () => {
    const user = userEvent.setup();
    render(<DevTools config={twoCategoriesConfig} />);
    await user.click(screen.getByRole("radio", { name: "Debugging" }));
    expect(screen.getByRole("button", { name: /Tool C/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tool A/ })).not.toBeInTheDocument();
  });

  it("shows the tools as tiles in the grid layout and keeps it for the session", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DevTools config={config} />);
    await user.click(screen.getByRole("radio", { name: "Grid" }));
    await user.click(screen.getByRole("button", { name: /Tool B/ }));
    expect(await screen.findByText("Tool B body")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Back to the tools" }));
    unmount();

    render(<DevTools config={config} />);

    expect(screen.getByRole("radio", { name: "Grid" })).toBeChecked();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("lists the search results even in the grid layout", async () => {
    const user = userEvent.setup();
    render(<DevTools config={config} />);
    await user.click(screen.getByRole("radio", { name: "Grid" }));
    await user.type(screen.getByTestId("devtools-search"), "tool");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("searches every category and hides the segmented control while searching", async () => {
    const user = userEvent.setup();
    render(<DevTools config={twoCategoriesConfig} />);
    await user.type(screen.getByTestId("devtools-search"), "tool");
    expect(screen.queryByTestId("devtools-categories")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tool A/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tool C/ })).toBeInTheDocument();
  });

  it("opens a tool as its own page, its header in place of the DevTools one", async () => {
    const user = userEvent.setup();
    render(<DevTools config={twoCategoriesConfig} />);
    await user.click(screen.getByRole("radio", { name: "Debugging" }));
    await user.click(screen.getByRole("button", { name: /Tool C/ }));

    expect(await screen.findByText("Tool C body")).toBeVisible();
    expect(screen.getByRole("heading", { level: 1, name: "Tool C" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "DevTools" })).not.toBeInTheDocument();
  });

  it("goes back from a tool to the Recent tab, whatever tab it was opened from", async () => {
    const user = userEvent.setup();
    render(<DevTools config={twoCategoriesConfig} />);
    await user.click(screen.getByRole("radio", { name: "Debugging" }));
    await user.click(screen.getByRole("button", { name: /Tool C/ }));
    await screen.findByText("Tool C body");

    await user.click(screen.getByRole("button", { name: "Back to the tools" }));

    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Recent" })).toBeChecked();
    expect(screen.getByRole("button", { name: /Tool C/ })).toBeInTheDocument();
  });

  it("closes from the back button when no tool is open", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<DevTools config={config} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("DevTools (web) — initialToolId", () => {
  it("opens on the requested tool", async () => {
    render(<DevTools config={config} initialToolId="tool-b" />);
    expect(await screen.findByText("Tool B body")).toBeVisible();
  });

  it("opens on the tool list for an id missing from the config", () => {
    render(<DevTools config={config} initialToolId="does-not-exist" />);
    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
  });

  it("adds the requested tool to the recent tools", async () => {
    render(<DevTools config={config} initialToolId="tool-b" />);
    await screen.findByText("Tool B body");
    expect(deserialize(localStorage.getItem(STORAGE_KEY) ?? "")).toEqual({
      recentToolIds: ["tool-b"],
    });
  });

  it("leaves DevTools from the back of the tool it was opened on", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<DevTools config={config} initialToolId="tool-b" onClose={onClose} />);
    await screen.findByText("Tool B body");

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Back to the tools" })).not.toBeInTheDocument();
  });

  it("goes back to the tools, not out of DevTools, from a tool opened in the list", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<DevTools config={config} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: /Tool A/ }));
    await screen.findByText("Tool A body");

    await user.click(screen.getByRole("button", { name: "Back to the tools" }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
  });
});

async function openAndLeave(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  fromTab = "Configuration",
) {
  await user.click(screen.getByRole("radio", { name: fromTab }));
  await user.click(screen.getByRole("button", { name: new RegExp(name) }));
  await screen.findByText(`${name} body`);
  await user.click(screen.getByRole("button", { name: "Back to the tools" }));
}

describe("DevTools (web) — Recent tab", () => {
  it("has no Recent tab until a tool was opened", () => {
    render(<DevTools config={twoCategoriesConfig} />);
    expect(screen.queryByRole("radio", { name: "Recent" })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Configuration" })).toBeChecked();
  });

  it("opens on the Recent tab, the last opened tool first, not on the tool left open", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DevTools config={config} />);
    await openAndLeave(user, "Tool A");
    await openAndLeave(user, "Tool B");
    await user.click(screen.getByRole("button", { name: /Tool A/ }));
    await screen.findByText("Tool A body");
    unmount();

    render(<DevTools config={config} />);

    expect(screen.queryByText("Tool A body")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Recent" })).toBeChecked();
    const names = screen.getAllByRole("button", { name: /^Tool / }).map(b => b.textContent);
    expect(names[0]).toContain("Tool A");
    expect(names[1]).toContain("Tool B");
  });

  it("lists tools of every category in Recent", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DevTools config={twoCategoriesConfig} />);
    await openAndLeave(user, "Tool A");
    await openAndLeave(user, "Tool C", "Debugging");
    unmount();

    render(<DevTools config={twoCategoriesConfig} />);

    expect(screen.getByRole("button", { name: /Tool C/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tool A/ })).toBeInTheDocument();
  });

  it("reopens on the Recent tab after closing from another tab", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DevTools config={twoCategoriesConfig} />);
    await openAndLeave(user, "Tool A");
    await user.click(screen.getByRole("radio", { name: "Debugging" }));
    unmount();

    render(<DevTools config={twoCategoriesConfig} />);

    expect(screen.getByRole("radio", { name: "Recent" })).toBeChecked();
  });

  it("searches all tools and hides the Recent tab while searching", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DevTools config={twoCategoriesConfig} />);
    await openAndLeave(user, "Tool A");
    unmount();

    render(<DevTools config={twoCategoriesConfig} />);
    await user.type(screen.getByTestId("devtools-search"), "tool c");

    expect(screen.queryByTestId("devtools-categories")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tool C/ })).toBeInTheDocument();
  });
});

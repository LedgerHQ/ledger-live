import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { DevTools } from "./DevTools";
import { STORAGE_KEY, deserialize, serialize } from "../utils/devToolsStorageUtils";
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
  it("counts every tool in the header", () => {
    render(<DevTools config={twoCategoriesConfig} />);
    expect(screen.getByTestId("devtools-header")).toHaveTextContent("(2)");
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

  it("goes back from a tool to the list of its category", async () => {
    const user = userEvent.setup();
    render(<DevTools config={twoCategoriesConfig} />);
    await user.click(screen.getByRole("radio", { name: "Debugging" }));
    await user.click(screen.getByRole("button", { name: /Tool C/ }));
    await screen.findByText("Tool C body");

    await user.click(screen.getByRole("button", { name: "Back to the tools" }));

    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Debugging" })).toBeChecked();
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
  it("opens on the requested tool rather than the stored one", async () => {
    localStorage.setItem(STORAGE_KEY, serialize({ activeToolId: "tool-a" }));
    render(<DevTools config={config} initialToolId="tool-b" />);
    expect(await screen.findByText("Tool B body")).toBeVisible();
    expect(screen.queryByText("Tool A body")).not.toBeInTheDocument();
  });

  it("restores the stored tool for an id missing from the config", async () => {
    localStorage.setItem(STORAGE_KEY, serialize({ activeToolId: "tool-a" }));
    render(<DevTools config={config} initialToolId="does-not-exist" />);
    expect(await screen.findByText("Tool A body")).toBeVisible();
  });

  it("records the requested tool as the last one used", async () => {
    render(<DevTools config={config} initialToolId="tool-b" />);
    await screen.findByText("Tool B body");
    expect(deserialize(localStorage.getItem(STORAGE_KEY) ?? "")).toMatchObject({
      activeToolId: "tool-b",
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

  it("goes back to the tools from a tool restored from the last session", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    localStorage.setItem(STORAGE_KEY, serialize({ activeToolId: "tool-a" }));
    render(<DevTools config={config} onClose={onClose} />);
    await screen.findByText("Tool A body");

    await user.click(screen.getByRole("button", { name: "Back to the tools" }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
  });
});

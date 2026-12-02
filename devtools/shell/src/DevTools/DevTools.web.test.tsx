import { render, screen } from "@support/jest/devtools/web";
import { DevTools } from "./DevTools";
import { STORAGE_KEY, deserialize, serialize } from "../utils/devToolsStorageUtils";
import { mockDevToolsConfig } from "../../jest/test-utils";

jest.mock("@devtools/registry", () => {
  const actual = jest.requireActual("@devtools/registry");
  const { createElement } = jest.requireActual("react");
  const makeMockTool = (label: string) => ({
    label,
    category: actual.Category.CONFIGURATION,
    loader: () => Promise.resolve({ default: () => createElement("p", null, `${label} body`) }),
  });
  return {
    ...actual,
    tools: {
      "tool-a": makeMockTool("Tool A"),
      "tool-b": makeMockTool("Tool B"),
    },
  };
});

const config = mockDevToolsConfig([
  { id: "tool-a", config: {} },
  { id: "tool-b", config: {} },
]);

beforeEach(() => {
  localStorage.clear();
});

describe("DevTools (web)", () => {
  it("renders the shell with nav and content area", () => {
    render(<DevTools />);
    expect(screen.getByTestId("devtools")).toBeInTheDocument();
    expect(screen.getByTestId("devtools-nav")).toBeInTheDocument();
  });

  it("shows empty state when no tool is selected", () => {
    render(<DevTools />);
    expect(screen.getByText(/What do you need to inspect/i)).toBeInTheDocument();
  });

  it("shows the internal tools warning strip", () => {
    render(<DevTools />);
    expect(screen.getByText(/Internal tools/)).toBeInTheDocument();
  });
});

describe("DevTools (web) — initialToolId", () => {
  it("opens on the requested tool", async () => {
    render(<DevTools config={config} initialToolId="tool-b" />);
    expect(await screen.findByText("Tool B body")).toBeVisible();
    expect(screen.queryByText(/What do you need to inspect/i)).not.toBeInTheDocument();
  });

  it("opens on the requested tool rather than the stored one", async () => {
    localStorage.setItem(STORAGE_KEY, serialize({ activeToolId: "tool-a" }));
    render(<DevTools config={config} initialToolId="tool-b" />);
    expect(await screen.findByText("Tool B body")).toBeVisible();
    expect(screen.queryByText("Tool A body")).not.toBeInTheDocument();
  });

  it("shows the overview for an id missing from the config", () => {
    render(<DevTools config={config} initialToolId="does-not-exist" />);
    expect(screen.getByText(/What do you need to inspect/i)).toBeVisible();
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
});

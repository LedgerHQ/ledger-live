import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccountTitle, BalanceView, gateRead, OperationView, Section } from "./index";
import type { AccountOperationToolWindow } from "./types";

const window = (queryKey: string, readAt: number): AccountOperationToolWindow => ({
  queryKey,
  label: queryKey,
  reading: false,
  readAt,
  hasMore: false,
  rows: [],
});

describe("Section", () => {
  it("shows a placeholder until a read answered, then its data", () => {
    const { rerender } = render(
      <Section title="balance" read={{ reading: false }} onRead={jest.fn()}>
        data
      </Section>,
    );
    expect(screen.getByText("not fetched yet")).toBeVisible();
    rerender(
      <Section title="balance" read={{ reading: false, readAt: 1 }} onRead={jest.fn()}>
        data
      </Section>,
    );
    expect(screen.getByText("data")).toBeVisible();
  });

  it("shows the error of a failed read, and reads on click", async () => {
    const onRead = jest.fn();
    render(
      <Section title="balance" read={{ reading: false, error: "Error: down" }} onRead={onRead}>
        data
      </Section>,
    );
    expect(screen.getByText("Error: down")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Read" }));
    expect(onRead).toHaveBeenCalled();
  });
});

describe("AccountTitle", () => {
  it("reveals the descriptor under the UUID", () => {
    render(<AccountTitle accountUUID="uuid-1" descriptor="account:1:x" />);
    expect(screen.getByText("uuid-1")).toBeVisible();
    expect(screen.getByText("account:1:x")).toBeInTheDocument();
  });
});

describe("BalanceView", () => {
  const rows = [
    { assetId: "ethereum", balance: "1", empty: false },
    { assetId: "usdc", balance: "2", empty: false },
  ];

  it("checks one asset at a time", async () => {
    const onAssetChange = jest.fn();
    render(<BalanceView rows={rows} asset="ethereum" onAssetChange={onAssetChange} />);
    expect(screen.getByRole("checkbox", { name: /Use ethereum/ })).toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: /Use usdc/ }));
    expect(onAssetChange).toHaveBeenCalledWith("usdc");
    await userEvent.click(screen.getByRole("checkbox", { name: /Use ethereum/ }));
    expect(onAssetChange).toHaveBeenCalledWith(undefined);
  });

  it("offers no checkbox for a single asset, or without a handler", () => {
    const { rerender } = render(<BalanceView rows={rows} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    rerender(<BalanceView rows={rows.slice(0, 1)} onAssetChange={jest.fn()} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});

describe("OperationView", () => {
  it("collapses every window on mount, then opens the one a read answered", async () => {
    const props = { onRead: jest.fn(), onReadMore: jest.fn() };
    const { rerender } = render(
      <OperationView {...props} windows={[window("old", 1), window("last", 2)]} />,
    );
    expect(screen.getByRole("button", { name: /last/ })).toHaveAttribute("aria-expanded", "false");
    rerender(<OperationView {...props} windows={[window("old", 1), window("last", 3)]} />);
    expect(screen.getByRole("button", { name: /old/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: /last/ })).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: /last/ }));
    rerender(<OperationView {...props} windows={[window("old", 1), window("last", 4)]} />);
    expect(screen.getByRole("button", { name: /last/ })).toHaveAttribute("aria-expanded", "true");
  });

  it("leaves the asset out of a window's name", () => {
    render(
      <OperationView
        onRead={jest.fn()}
        onReadMore={jest.fn()}
        windows={[{ ...window("q", 1), label: "filter ethereum · limit 20" }]}
      />,
    );
    expect(screen.getByRole("button", { name: /limit 20/ })).not.toHaveTextContent("ethereum");
  });
});

describe("first read", () => {
  it("opens the window the first read answers", () => {
    const view = (windows: AccountOperationToolWindow[]) => (
      <Section
        title="operation"
        read={{ reading: false, readAt: windows[0]?.readAt }}
        onRead={jest.fn()}
        keepMounted
      >
        <OperationView windows={windows} onRead={jest.fn()} onReadMore={jest.fn()} />
      </Section>
    );
    const { rerender } = render(view([{ ...window("q", 0), readAt: undefined }]));
    rerender(view([{ ...window("q", 5), hasMore: true }]));
    expect(screen.getByText("Read more")).toBeVisible();
  });
});

describe("gateRead", () => {
  it("reports an asset error when only an asset was read", () => {
    const state = gateRead({
      accountUUID: "a",
      reading: false,
      assets: [{ assetId: "x", reading: false, error: "Error: down" }],
    } as never);
    expect(state.error).toBe("Error: down");
  });
});

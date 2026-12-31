import { fireEvent } from "@testing-library/react";

import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@support/jest/devtools/web";
import { ToolTabStrip } from "./ToolTabStrip";

const tabs = [
  { id: "feature-flags", label: "Feature flags" },
  { id: "env", label: "Environment variables" },
  { id: "cloud-sync", label: "Ledger Sync" },
];

function renderStrip(props: Partial<Parameters<typeof ToolTabStrip>[0]> = {}) {
  const onSelect = jest.fn();
  const onClose = jest.fn();
  const view = render(
    <ToolTabStrip tabs={tabs} onSelect={onSelect} onClose={onClose} {...props} />,
  );
  return { ...view, onSelect, onClose };
}

function StatefulStrip() {
  const [open, setOpen] = useState(tabs);
  return (
    <ToolTabStrip
      tabs={open}
      activeId="feature-flags"
      onSelect={jest.fn()}
      onClose={id => setOpen(current => current.filter(tab => tab.id !== id))}
    />
  );
}

const scrollIntoView = jest.fn();

beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

beforeEach(() => scrollIntoView.mockClear());

const segment = (name: RegExp | string) => screen.getByRole("radio", { name });

describe("ToolTabStrip", () => {
  it("names its group", () => {
    renderStrip();
    expect(screen.getByRole("group", { name: "Open tools" })).toBeVisible();
  });

  it("has one segment per open tool", () => {
    renderStrip();
    expect(screen.getByRole("radiogroup")).toBeVisible();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("checks only the active tool", () => {
    renderStrip({ activeId: "env" });
    expect(segment(/Environment variables/)).toBeChecked();
    expect(segment(/Ledger Sync/)).not.toBeChecked();
  });

  it("checks nothing without an active tool", () => {
    renderStrip();
    screen.getAllByRole("radio").forEach(radio => expect(radio).not.toBeChecked());
  });

  it("marks the tool open in split", () => {
    renderStrip({ activeId: "env", splitId: "cloud-sync" });
    expect(within(segment(/Ledger Sync/)).getByText("(open in split)")).toBeVisible();
    expect(
      within(segment(/Environment variables/)).queryByText("(open in split)"),
    ).not.toBeInTheDocument();
  });

  it("selects a tool on click", async () => {
    const { onSelect } = renderStrip();
    await userEvent.click(segment(/Ledger Sync/));
    expect(onSelect).toHaveBeenCalledWith("cloud-sync");
  });

  describe("closing", () => {
    it("closes a tool with its close handle, without selecting it", async () => {
      const { onClose, onSelect } = renderStrip();
      const handle = within(segment(/Environment variables/)).getByTestId("tool-tab-close");
      await userEvent.click(handle);
      expect(onClose).toHaveBeenCalledWith("env");
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("keeps the focus off the segment when the handle is clicked", async () => {
      renderStrip();
      await userEvent.click(within(segment(/Ledger Sync/)).getByTestId("tool-tab-close"));
      expect(segment(/Ledger Sync/)).not.toHaveFocus();
    });

    it.each(["Delete", "Backspace"])("closes the focused tool with %s", async key => {
      const { onClose } = renderStrip();
      segment(/Environment variables/).focus();
      await userEvent.keyboard(`{${key}}`);
      expect(onClose).toHaveBeenCalledWith("env");
    });

    it("ignores other keys", async () => {
      const { onClose } = renderStrip();
      segment(/Environment variables/).focus();
      await userEvent.keyboard("a");
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it("renders no container when no tool is open", () => {
    renderStrip({ tabs: [] });
    expect(screen.queryByTestId("tool-tab-strip")).not.toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });

  it("asks Lumen to read its scroll arrows again once the sliding pill stops", () => {
    renderStrip({ activeId: "env" });
    const scroller = screen.getByRole("radiogroup").parentElement as HTMLElement;
    const onScroll = jest.fn();
    scroller.addEventListener("scroll", onScroll);
    fireEvent.transitionEnd(screen.getByRole("radiogroup"));
    expect(onScroll).toHaveBeenCalledTimes(1);
  });

  describe("closing with the keyboard", () => {
    it("focuses the next tab", async () => {
      render(<StatefulStrip />);
      segment(/Environment variables/).focus();
      await userEvent.keyboard("{Delete}");
      expect(
        screen.queryByRole("radio", { name: /Environment variables/ }),
      ).not.toBeInTheDocument();
      expect(segment(/Ledger Sync/)).toHaveFocus();
    });

    it("focuses the previous tab when the last one closes", async () => {
      render(<StatefulStrip />);
      segment(/Ledger Sync/).focus();
      await userEvent.keyboard("{Backspace}");
      expect(segment(/Environment variables/)).toHaveFocus();
    });

    it("keeps working on the next tab, as the focus did not leave the strip", async () => {
      render(<StatefulStrip />);
      segment(/Feature flags/).focus();
      await userEvent.keyboard("{Delete}{Delete}");
      expect(screen.getAllByRole("radio")).toHaveLength(1);
      expect(segment(/Ledger Sync/)).toHaveFocus();
    });
  });

  describe("revealing the selection", () => {
    it("scrolls a tool opened later into view", () => {
      const { rerender, onSelect, onClose } = renderStrip({ activeId: "feature-flags" });
      scrollIntoView.mockClear();
      rerender(
        <ToolTabStrip tabs={tabs} activeId="cloud-sync" onSelect={onSelect} onClose={onClose} />,
      );
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(segment(/Ledger Sync/));
    });

    it("does not scroll when the active tool is unchanged", () => {
      const { rerender, onSelect, onClose } = renderStrip({ activeId: "env" });
      scrollIntoView.mockClear();
      rerender(<ToolTabStrip tabs={tabs} activeId="env" onSelect={onSelect} onClose={onClose} />);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe("keyboard navigation of the group", () => {
    it("makes only the active tool a tab stop", () => {
      renderStrip({ activeId: "env" });
      expect(segment(/Environment variables/)).toHaveAttribute("tabindex", "0");
      expect(segment(/Feature flags/)).toHaveAttribute("tabindex", "-1");
      expect(segment(/Ledger Sync/)).toHaveAttribute("tabindex", "-1");
    });

    it("makes the first tool the tab stop when none is active", () => {
      renderStrip();
      expect(segment(/Feature flags/)).toHaveAttribute("tabindex", "0");
      expect(segment(/Ledger Sync/)).toHaveAttribute("tabindex", "-1");
    });

    it("selects and focuses the next tool with the right arrow", async () => {
      const { onSelect } = renderStrip({ activeId: "feature-flags" });
      segment(/Feature flags/).focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(onSelect).toHaveBeenCalledWith("env");
      expect(segment(/Environment variables/)).toHaveFocus();
    });

    it("wraps from the last tool to the first with the right arrow", async () => {
      const { onSelect } = renderStrip({ activeId: "cloud-sync" });
      segment(/Ledger Sync/).focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(onSelect).toHaveBeenCalledWith("feature-flags");
    });

    it("goes to the ends with Home and End", async () => {
      const { onSelect } = renderStrip({ activeId: "env" });
      segment(/Environment variables/).focus();
      await userEvent.keyboard("{End}");
      expect(onSelect).toHaveBeenLastCalledWith("cloud-sync");
      await userEvent.keyboard("{Home}");
      expect(onSelect).toHaveBeenLastCalledWith("feature-flags");
    });
  });
});

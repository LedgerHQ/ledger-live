import React from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import { render, screen, waitFor } from "tests/testSetup";
import { SideDrawer } from "~/renderer/components/SideDrawer";
import { ExecutorDialogOpenMarker } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";

describe("SideDrawer", () => {
  let modalsContainer: HTMLDivElement;

  beforeEach(() => {
    modalsContainer = document.createElement("div");
    modalsContainer.id = "modals";
    document.body.appendChild(modalsContainer);
  });

  afterEach(() => modalsContainer.remove());

  it("should let a dialog opened above the drawer receive clicks", async () => {
    const onClose = jest.fn();
    const { user } = render(
      <>
        <SideDrawer isOpen>
          <button type="button">drawer button</button>
        </SideDrawer>
        <Dialog open>
          <DialogContent>
            <button type="button" onClick={onClose}>
              dialog close
            </button>
          </DialogContent>
        </Dialog>
      </>,
      { initialState: { dialogs: { FINISH_POST_ONBOARDING: true } } },
    );

    expect(screen.getByTestId("side-drawer-container")).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "dialog close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe("with an executor dialog", () => {
    const renderDrawer = (executorOpen: boolean, onRequestClose = jest.fn()) => (
      <>
        <SideDrawer isOpen onRequestClose={onRequestClose}>
          <button type="button">drawer button</button>
        </SideDrawer>
        {executorOpen && (
          <>
            <ExecutorDialogOpenMarker />
            <Dialog open>
              <DialogContent>
                <button type="button">dialog action</button>
              </DialogContent>
            </Dialog>
          </>
        )}
      </>
    );

    it("should close on Escape when no executor dialog is open", async () => {
      const onRequestClose = jest.fn();
      const { user } = render(renderDrawer(false, onRequestClose));

      await user.keyboard("{Escape}");

      expect(onRequestClose).toHaveBeenCalledTimes(1);
    });

    it("should leave Escape to the executor dialog", async () => {
      const onRequestClose = jest.fn();
      const { user } = render(renderDrawer(true, onRequestClose));

      await user.keyboard("{Escape}");

      expect(onRequestClose).not.toHaveBeenCalled();
    });

    it("should not close on Escape while the executor dialog is open, even if unhandled", async () => {
      const onRequestClose = jest.fn();
      const { user } = render(
        <>
          <SideDrawer isOpen onRequestClose={onRequestClose}>
            <button type="button">drawer button</button>
          </SideDrawer>
          <ExecutorDialogOpenMarker />
        </>,
      );

      await user.keyboard("{Escape}");

      expect(onRequestClose).not.toHaveBeenCalled();
    });

    it("should ignore an Escape another layer already handled", () => {
      const onRequestClose = jest.fn();
      render(renderDrawer(false, onRequestClose));

      const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
      event.preventDefault();
      window.dispatchEvent(event);

      expect(onRequestClose).not.toHaveBeenCalled();
    });

    describe("hideWhileExecutorDialogOpen", () => {
      const renderOptInDrawer = (executorOpen: boolean, hideWhileExecutorDialogOpen: boolean) => (
        <>
          <SideDrawer isOpen hideWhileExecutorDialogOpen={hideWhileExecutorDialogOpen}>
            <button type="button">drawer button</button>
          </SideDrawer>
          {executorOpen && <ExecutorDialogOpenMarker />}
        </>
      );

      it("should conceal the drawer while an executor dialog is open, then show it again", async () => {
        const { rerender } = render(renderOptInDrawer(true, true));
        const drawer = screen.getByTestId("side-drawer-container");

        await waitFor(() => expect(drawer).toHaveStyle({ opacity: "0", pointerEvents: "none" }));
        expect(drawer).toHaveAttribute("inert");

        rerender(renderOptInDrawer(false, true));

        await waitFor(() => expect(drawer).not.toHaveStyle({ opacity: "0" }));
        expect(drawer).not.toHaveAttribute("inert");
      });

      it("should conceal the drawer at once and only animate showing it again", () => {
        const { rerender } = render(renderOptInDrawer(true, true));
        const drawer = screen.getByTestId("side-drawer-container");

        expect(drawer.style.opacity).toBe("0");
        expect(drawer.style.transition).toBe("none");

        rerender(renderOptInDrawer(false, true));

        expect(drawer.style.transition).toBe("");
      });

      it("should keep the drawer visible during an executor dialog when not opted in", () => {
        render(renderOptInDrawer(true, false));

        expect(screen.getByTestId("side-drawer-container")).not.toHaveStyle({ opacity: "0" });
        expect(screen.getByTestId("side-drawer-container")).not.toHaveAttribute("inert");
      });
    });

    it("should trap the focus again once the executor dialog is gone", async () => {
      const { rerender } = render(renderDrawer(true));
      const drawer = screen.getByTestId("side-drawer-container");
      expect(drawer).not.toContainElement(document.activeElement as HTMLElement | null);

      rerender(renderDrawer(false));

      await waitFor(() =>
        expect(drawer).toContainElement(document.activeElement as HTMLElement | null),
      );
    });
  });
});

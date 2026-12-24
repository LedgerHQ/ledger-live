import React, { lazy, useContext } from "react";
import { config } from "react-transition-group";
import { act, render, screen } from "tests/testSetup";
import { ExecutorDialogOpenMarker } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import Drawer from "../Drawer";
import DrawerProvider, { context } from "../Provider";

type OpenDrawerProps = {
  readonly Content: React.ComponentType;
  readonly hideWhileExecutorDialogOpen: boolean;
};

function deferredContent() {
  const pending: { load?: () => void } = {};
  const Content = lazy(
    () =>
      new Promise<{ default: React.ComponentType }>(resolve => {
        pending.load = () => resolve({ default: () => <p>drawer content</p> });
      }),
  );
  return { Content, load: () => pending.load?.() };
}

function OpenDrawerButton({ Content, hideWhileExecutorDialogOpen }: OpenDrawerProps) {
  const { setDrawer } = useContext(context);
  return (
    <>
      <button type="button" onClick={() => setDrawer(Content, {}, { hideWhileExecutorDialogOpen })}>
        open
      </button>
      <button type="button" onClick={() => setDrawer()}>
        close
      </button>
    </>
  );
}

describe("Drawer", () => {
  let modalsContainer: HTMLDivElement;

  beforeEach(() => {
    modalsContainer = document.createElement("div");
    modalsContainer.id = "modals";
    document.body.appendChild(modalsContainer);
  });

  afterEach(() => modalsContainer.remove());

  const openDrawer = (Content: React.ComponentType, hideWhileExecutorDialogOpen: boolean) => {
    render(
      <DrawerProvider>
        <OpenDrawerButton
          Content={Content}
          hideWhileExecutorDialogOpen={hideWhileExecutorDialogOpen}
        />
        <Drawer />
      </DrawerProvider>,
    );
    act(() => screen.getByRole("button", { name: "open" }).click());
    return screen.getByTestId("side-drawer-container");
  };

  it("should stay concealed until its content has loaded when it hides for the executor dialog", async () => {
    const { Content, load } = deferredContent();
    const drawer = openDrawer(Content, true);

    expect(drawer.style.opacity).toBe("0");

    await act(async () => load());

    expect(screen.getByText("drawer content")).toBeInTheDocument();
    expect(drawer.style.opacity).toBe("");
  });

  it("should show at once while its content loads otherwise", () => {
    const { Content } = deferredContent();

    expect(openDrawer(Content, false).style.opacity).toBe("");
  });

  describe("while it animates closed", () => {
    beforeEach(() => {
      config.disabled = false;
    });

    afterEach(() => {
      config.disabled = true;
    });

    it("should stay concealed when it was concealed for the executor dialog", () => {
      const drawer = openDrawer(ExecutorDialogOpenMarker, true);

      act(() => screen.getByRole("button", { name: "close" }).click());

      expect(drawer).toBeInTheDocument();
      expect(drawer.style.opacity).toBe("0");
    });

    it("should stay visible when it was visible", () => {
      const drawer = openDrawer(() => <p>drawer content</p>, true);

      act(() => screen.getByRole("button", { name: "close" }).click());

      expect(drawer).toBeInTheDocument();
      expect(drawer.style.opacity).toBe("");
    });
  });
});

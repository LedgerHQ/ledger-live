import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen } from "@testing-library/react";
import { setupInfoTestIds } from "../../../../testIds";
import { createFakePorts } from "../../../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../../../hooks/DeviceOnboardingFlowPortsProvider";
import { SetupInfo } from "./SetupInfo";
import type { SetupInfoProps } from "./types";
import { englishCopy } from "../../../../__tests__/englishCopy";

const onboarding = englishCopy.deviceOnboarding;

// The Lumen stub never dismisses: the `dismiss` button stands for Escape and an outside click.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  const DialogState = React.createContext({ open: false, requestClose: (_open: boolean) => {} });

  function Dialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const state = React.useMemo(
      () => ({ open: props.open, requestClose: props.onOpenChange }),
      [props.open, props.onOpenChange],
    );
    return (
      <DialogState.Provider value={state}>
        <lumen.Dialog {...props} />
      </DialogState.Provider>
    );
  }

  function DialogContent({
    onCloseAutoFocus,
    ...props
  }: Record<string, unknown> & { onCloseAutoFocus?: (event: Event) => void }) {
    const { open, requestClose } = React.useContext(DialogState);
    const wasOpen = React.useRef(false);
    React.useEffect(() => {
      if (wasOpen.current && !open) onCloseAutoFocus?.(new Event("focus", { cancelable: true }));
      wasOpen.current = open;
    }, [open, onCloseAutoFocus]);
    return (
      <>
        <lumen.DialogContent {...props} />
        {props.children ? (
          <button
            type="button"
            aria-label="Dismiss"
            data-testid="dismiss"
            onClick={() => requestClose(false)}
          />
        ) : null}
      </>
    );
  }

  function DialogHeader({ title, onClose }: { title?: string; onClose?: () => void }) {
    const { requestClose } = React.useContext(DialogState);
    return (
      <div>
        {title ? <h2>{title}</h2> : null}
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            onClose?.();
            requestClose(false);
          }}
        />
      </div>
    );
  }

  const overrides: Record<string, unknown> = { Dialog, DialogContent, DialogHeader };
  return new Proxy(lumen, {
    get: (target, name: string) =>
      name in overrides ? overrides[name] : Reflect.get(target, name),
  });
});

const COPY = { en: { translation: englishCopy } };

const linking = { openExternal: jest.fn() };

function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <I18nTestProvider resources={COPY}>
      <LinkingProvider config={linking}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          {children}
        </DeviceOnboardingFlowPortsProvider>
      </LinkingProvider>
    </I18nTestProvider>
  );
}

function renderSetupInfo(props: Partial<SetupInfoProps> = {}) {
  const allProps: SetupInfoProps = {
    card: "setupChoice",
    suspendSheets: false,
    reportsRecoveryKey: true,
    ...props,
  };
  const view = render(<SetupInfo {...allProps} />, { wrapper: Providers });
  const rerender = (next: Partial<SetupInfoProps>) =>
    view.rerender(<SetupInfo {...allProps} {...next} />);

  return { rerender };
}

const card = () => screen.getByTestId(setupInfoTestIds.card);
const sheet = () => screen.queryByTestId(setupInfoTestIds.sheet);

describe("SetupInfo on the web", () => {
  beforeEach(() => linking.openExternal.mockClear());

  it("should render nothing without a card", () => {
    renderSetupInfo({ card: undefined });

    expect(screen.queryByTestId(setupInfoTestIds.card)).toBeNull();
    expect(sheet()).toBeNull();
  });

  it("should give the card the resting and pressed backgrounds of both themes", () => {
    renderSetupInfo();

    expect(card()).toHaveClass(
      "bg-[rgba(0,0,0,0.06)]",
      "dark:bg-[rgba(255,255,255,0.12)]",
      "active:bg-[rgba(0,0,0,0.2)]",
      "dark:active:bg-[rgba(255,255,255,0.2)]",
    );
  });

  it("should show the card without opening the dialog", () => {
    renderSetupInfo();

    expect(card()).toHaveTextContent(onboarding.setup.info.cards.setupChoice);
    expect(sheet()).toBeNull();
  });

  it("should show a chevron in the card's trailing slot", () => {
    renderSetupInfo();

    expect(screen.getByTestId(setupInfoTestIds.cardChevron)).toBeVisible();
  });

  describe("set up or restore", () => {
    it("should list the two rows, with the Recovery Key in the restore row", () => {
      renderSetupInfo();

      fireEvent.click(card());

      expect(sheet()).toHaveTextContent(onboarding.setup.info.setupChoice.newDevice.title);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.setupChoice.restore.title);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.setupChoice.restore.description);
    });

    it("should drop the Recovery Key from the restore row when the device lacks it", () => {
      renderSetupInfo({ reportsRecoveryKey: false });

      fireEvent.click(card());

      expect(sheet()).toHaveTextContent(
        onboarding.setup.info.setupChoice.restore.descriptionWithoutRecoveryKey,
      );
    });

    it("should open the FAQ from the link", () => {
      renderSetupInfo();
      fireEvent.click(card());

      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(screen.getByTestId(setupInfoTestIds.sheetLink)).toHaveTextContent(
        onboarding.setup.info.faq,
      );
      expect(linking.openExternal).toHaveBeenCalledWith("https://support.ledger.com");
    });
  });

  describe("secret recovery phrase", () => {
    it("should show the illustration, the paragraph and the Ledger Academy link", () => {
      renderSetupInfo({ card: "recoveryPhrase" });

      fireEvent.click(card());
      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(sheet()?.querySelector("img")).not.toBeNull();
      expect(sheet()).toHaveTextContent(onboarding.setup.info.recoveryPhrase.description);
      expect(linking.openExternal).toHaveBeenCalledWith(
        "https://www.ledger.com/academy/crypto/what-is-a-recovery-phrase",
      );
    });
  });

  describe("restore choice", () => {
    it("should have no title and name the dialog after the card", () => {
      renderSetupInfo({ card: "restoreChoice" });

      fireEvent.click(card());

      expect(sheet()).toHaveAccessibleName(onboarding.setup.info.cards.restoreChoice);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.restoreChoice.recoveryPhrase.title);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.restoreChoice.recoveryKey.title);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.restoreChoice.recover.title);
    });

    it("should drop the Recovery Key row when the device lacks it", () => {
      renderSetupInfo({ card: "restoreChoice", reportsRecoveryKey: false });

      fireEvent.click(card());

      expect(sheet()).not.toHaveTextContent(onboarding.setup.info.restoreChoice.recoveryKey.title);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.restoreChoice.recover.title);
    });
  });

  describe("recovery key", () => {
    it("should show the illustration, two paragraphs and the Learn how to use link", () => {
      renderSetupInfo({ card: "recoveryKey" });

      fireEvent.click(card());
      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(sheet()?.querySelector("img")).not.toBeNull();
      expect(sheet()).toHaveTextContent(onboarding.setup.info.recoveryKey.description);
      expect(sheet()).toHaveTextContent(onboarding.setup.info.recoveryKey.inTheBox);
      expect(screen.getByTestId(setupInfoTestIds.sheetLink)).toHaveTextContent(
        onboarding.setup.info.recoveryKey.learnHowToUse,
      );
      expect(linking.openExternal).toHaveBeenCalledWith("https://support.ledger.com");
    });
  });

  describe("behavior", () => {
    it("should close from the close button and give the focus back to the card", () => {
      renderSetupInfo();
      fireEvent.click(card());

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(sheet()).toBeNull();
      expect(card()).toHaveFocus();
    });

    it("should close when the dialog is dismissed, by Escape or a click outside", () => {
      renderSetupInfo();
      fireEvent.click(card());

      fireEvent.click(screen.getByTestId("dismiss"));

      expect(sheet()).toBeNull();
    });

    it("should close when the card changes", () => {
      const { rerender } = renderSetupInfo();
      fireEvent.click(card());

      rerender({ card: "recoveryPhrase" });

      expect(sheet()).toBeNull();
    });

    it("should hide the dialog while another one is on top and bring it back after", () => {
      const { rerender } = renderSetupInfo();
      fireEvent.click(card());

      rerender({ suspendSheets: true });
      expect(sheet()).toBeNull();

      rerender({ suspendSheets: false });
      expect(sheet()).toBeVisible();
    });
  });
});

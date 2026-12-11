import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen } from "@testing-library/react";
import { setupInfoTestIds } from "../../../../testIds";
import { createFakePorts } from "../../../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../../../hooks/DeviceOnboardingFlowPortsProvider";
import { SetupInfo } from "./SetupInfo";
import type { SetupInfoProps } from "./types";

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

const COPY = {
  en: {
    translation: {
      "deviceOnboarding.setup.info.cards.setupChoice": "Set up or restore?",
      "deviceOnboarding.setup.info.cards.recoveryPhrase": "What’s a Secret Recovery Phrase?",
      "deviceOnboarding.setup.info.cards.recoveryKey": "What’s a Recovery Key?",
      "deviceOnboarding.setup.info.cards.restoreChoice": "Choose a backup to restore from",
      "deviceOnboarding.setup.info.faq": "View complete FAQ",
      "deviceOnboarding.setup.info.setupChoice.title": "Set up or restore?",
      "deviceOnboarding.setup.info.setupChoice.newDevice.title": "Set up as a new Ledger device",
      "deviceOnboarding.setup.info.setupChoice.newDevice.description": "Create a new wallet.",
      "deviceOnboarding.setup.info.setupChoice.restore.title": "Restore from backup",
      "deviceOnboarding.setup.info.setupChoice.restore.description":
        "Restore: phrase, Recovery Key, or Recover.",
      "deviceOnboarding.setup.info.setupChoice.restore.descriptionWithoutRecoveryKey":
        "Restore: phrase or Recover.",
      "deviceOnboarding.setup.info.recoveryPhrase.title": "What’s a Secret Recovery Phrase?",
      "deviceOnboarding.setup.info.recoveryPhrase.description": "24 words that back up your keys.",
      "deviceOnboarding.setup.info.recoveryKey.title": "What’s a Recovery Key?",
      "deviceOnboarding.setup.info.recoveryKey.description": "A card holding your backup.",
      "deviceOnboarding.setup.info.recoveryKey.inTheBox": "It is in the box.",
      "deviceOnboarding.setup.info.recoveryKey.learnHowToUse": "Learn how to use",
      "deviceOnboarding.setup.info.restoreChoice.recoveryPhrase.title": "Secret Recovery Phrase",
      "deviceOnboarding.setup.info.restoreChoice.recoveryPhrase.description": "Use your words.",
      "deviceOnboarding.setup.info.restoreChoice.recoveryKey.title": "Ledger Recovery Key",
      "deviceOnboarding.setup.info.restoreChoice.recoveryKey.description": "Use your key.",
      "deviceOnboarding.setup.info.restoreChoice.recover.title": "Ledger Recover subscription",
      "deviceOnboarding.setup.info.restoreChoice.recover.description": "Use your subscription.",
    },
  },
};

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

    expect(card()).toHaveTextContent("Set up or restore?");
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

      expect(sheet()).toHaveTextContent("Set up as a new Ledger device");
      expect(sheet()).toHaveTextContent("Restore from backup");
      expect(sheet()).toHaveTextContent("Restore: phrase, Recovery Key, or Recover.");
    });

    it("should drop the Recovery Key from the restore row when the device lacks it", () => {
      renderSetupInfo({ reportsRecoveryKey: false });

      fireEvent.click(card());

      expect(sheet()).toHaveTextContent("Restore: phrase or Recover.");
    });

    it("should open the FAQ from the link", () => {
      renderSetupInfo();
      fireEvent.click(card());

      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(screen.getByTestId(setupInfoTestIds.sheetLink)).toHaveTextContent("View complete FAQ");
      expect(linking.openExternal).toHaveBeenCalledWith("https://support.ledger.com");
    });
  });

  describe("secret recovery phrase", () => {
    it("should show the illustration, the paragraph and the Ledger Academy link", () => {
      renderSetupInfo({ card: "recoveryPhrase" });

      fireEvent.click(card());
      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(sheet()?.querySelector("img")).not.toBeNull();
      expect(sheet()).toHaveTextContent("24 words that back up your keys.");
      expect(linking.openExternal).toHaveBeenCalledWith(
        "https://www.ledger.com/academy/crypto/what-is-a-recovery-phrase",
      );
    });
  });

  describe("restore choice", () => {
    it("should have no title and name the dialog after the card", () => {
      renderSetupInfo({ card: "restoreChoice" });

      fireEvent.click(card());

      expect(sheet()).toHaveAccessibleName("Choose a backup to restore from");
      expect(sheet()).toHaveTextContent("Secret Recovery Phrase");
      expect(sheet()).toHaveTextContent("Ledger Recovery Key");
      expect(sheet()).toHaveTextContent("Ledger Recover subscription");
    });

    it("should drop the Recovery Key row when the device lacks it", () => {
      renderSetupInfo({ card: "restoreChoice", reportsRecoveryKey: false });

      fireEvent.click(card());

      expect(sheet()).not.toHaveTextContent("Ledger Recovery Key");
      expect(sheet()).toHaveTextContent("Ledger Recover subscription");
    });
  });

  describe("recovery key", () => {
    it("should show the illustration, two paragraphs and the Learn how to use link", () => {
      renderSetupInfo({ card: "recoveryKey" });

      fireEvent.click(card());
      fireEvent.click(screen.getByTestId(setupInfoTestIds.sheetLink));

      expect(sheet()?.querySelector("img")).not.toBeNull();
      expect(sheet()).toHaveTextContent("A card holding your backup.");
      expect(sheet()).toHaveTextContent("It is in the box.");
      expect(screen.getByTestId(setupInfoTestIds.sheetLink)).toHaveTextContent("Learn how to use");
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

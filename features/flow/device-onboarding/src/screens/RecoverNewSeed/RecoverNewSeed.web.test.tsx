import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { SeedPath } from "@features/platform-device-onboarding";
import { unseededProps } from "@features/platform-device-onboarding-analytics";
import { track, trackPage } from "@shared/analytics";
import { I18nTestProvider } from "@shared/i18n/testing";
import { recoverNewSeedTestIds } from "../../testIds";
import { englishCopy } from "../../__tests__/englishCopy";
import { RecoverNewSeedScreen } from "./RecoverNewSeed";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name) =>
      name === "useTheme" ? () => ({ colorScheme: "light" }) : Reflect.get(target, name),
  });
});

const FIRST_PHRASE_MS = 2000;
const NEXT_PHRASE_MS = 2300;

const resources = {
  en: {
    translation: {
      ...englishCopy,
      deviceOnboarding: {
        ...englishCopy.deviceOnboarding,
        karaoke: {
          ...englishCopy.deviceOnboarding.karaoke,
          clickToContinue: "Click to continue",
        },
      },
    },
  },
};

const funnel = {
  props: unseededProps(DeviceModelId.STAX, SeedPath.NewSeed),
  status: { ledgerSyncEligible: true, firmwareUpdateAvailability: "no" as const },
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function wait(ms: number) {
  act(() => void jest.advanceTimersByTime(ms));
}

function renderPitch(props: Partial<React.ComponentProps<typeof RecoverNewSeedScreen>> = {}) {
  const handlers = {
    onSkip: jest.fn(),
    onRemindLater: jest.fn(),
    onOpenLiveApp: jest.fn(),
    onClose: jest.fn(),
  };
  const element = (extra: typeof props) => (
    <I18nTestProvider resources={resources}>
      <RecoverNewSeedScreen {...handlers} {...props} {...extra} />
    </I18nTestProvider>
  );
  const view = render(element({}));
  return { ...handlers, rerenderWith: (extra: typeof props) => view.rerender(element(extra)) };
}

function showExplanation() {
  wait(FIRST_PHRASE_MS);
  wait(NEXT_PHRASE_MS);
  wait(NEXT_PHRASE_MS);
}

function openDetail(props: Partial<React.ComponentProps<typeof RecoverNewSeedScreen>> = {}) {
  const rendered = renderPitch({ showsDetail: true, ...props });
  showExplanation();
  fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
  return rendered;
}

function sentInOrder(): string[] {
  const pages = jest.mocked(trackPage).mock.calls.map(([page], index) => ({
    order: jest.mocked(trackPage).mock.invocationCallOrder[index],
    label: `Page ${page.category}`,
  }));
  const events = jest.mocked(track).mock.calls.map(([event], index) => ({
    order: jest.mocked(track).mock.invocationCallOrder[index],
    label: event,
  }));
  return [...pages, ...events].sort((a, b) => a.order - b.order).map(({ label }) => label);
}

describe("RecoverNewSeedScreen (web)", () => {
  it("shows the three phrases on their own, then the explanation", () => {
    renderPitch();

    expect(screen.getByText("There’s no such thing as too many backups.")).toBeVisible();
    expect(screen.queryByText("Especially an encrypted backup.")).toBeNull();

    wait(FIRST_PHRASE_MS - 1);
    expect(screen.queryByText("Especially an encrypted backup.")).toBeNull();
    wait(1);
    expect(screen.getByText("Especially an encrypted backup.")).toBeVisible();

    wait(NEXT_PHRASE_MS - 1);
    expect(screen.queryByText("A backup that’s there when you need it.")).toBeNull();
    wait(1);
    expect(screen.getByText("A backup that’s there when you need it.")).toBeVisible();
    expect(screen.queryByTestId(recoverNewSeedTestIds.protect)).toBeNull();

    wait(NEXT_PHRASE_MS);
    expect(screen.getByText("Restore access to your wallet with Ledger Recover")).toBeVisible();
    expect(screen.getByTestId(recoverNewSeedTestIds.protect)).toHaveTextContent(
      "Start your free trial",
    );
    expect(screen.getByTestId(recoverNewSeedTestIds.skip)).toHaveTextContent("Skip for now");
    expect(screen.getByText(/Service provided by Coincover/)).toBeVisible();
  });

  it("moves on at once when the user clicks, like the intro karaoke", () => {
    renderPitch();

    fireEvent.click(screen.getByRole("button", { name: "Click to continue" }));

    expect(screen.getByText("Especially an encrypted backup.")).toBeVisible();
  });

  it("goes on when the user skips", () => {
    const { onSkip, onOpenLiveApp } = renderPitch();
    showExplanation();

    fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.skip));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onOpenLiveApp).not.toHaveBeenCalled();
  });

  it("opens Recover straight away when the detail flag is off", () => {
    const { onOpenLiveApp } = renderPitch({ showsDetail: false });
    showExplanation();

    fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));

    expect(onOpenLiveApp).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId(recoverNewSeedTestIds.sheet)).toBeNull();
  });

  describe("with the detail flag on", () => {
    it("opens the dialog with the three rows and both buttons", () => {
      const { onOpenLiveApp } = openDetail();

      expect(screen.getByText("How does Ledger Recover work?")).toBeVisible();
      expect(screen.getByText("Protected by your identity")).toBeVisible();
      expect(screen.getByText("Your face and ID are the key to unlock a restore.")).toBeVisible();
      expect(screen.getByText("Enhanced digital security")).toBeVisible();
      expect(screen.getByText("Recover anytime, anywhere")).toBeVisible();
      expect(screen.getByTestId(recoverNewSeedTestIds.sheetStart)).toHaveTextContent(
        "Get started now (~10min)",
      );
      expect(screen.getByTestId(recoverNewSeedTestIds.sheetRemind)).toHaveTextContent(
        "Remind me later",
      );
      expect(onOpenLiveApp).not.toHaveBeenCalled();
    });

    it("opens Recover from Get started now", () => {
      const { onOpenLiveApp } = openDetail();

      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.sheetStart));

      expect(onOpenLiveApp).toHaveBeenCalledTimes(1);
    });

    it("defers Recover from Remind me later", () => {
      const { onRemindLater } = openDetail();

      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.sheetRemind));

      expect(onRemindLater).toHaveBeenCalledTimes(1);
    });

    it("hides while the quit confirmation is open and comes back when it closes", () => {
      const { rerenderWith } = openDetail();

      rerenderWith({ showsDetail: true, suspendSheets: true });
      expect(screen.queryByTestId(recoverNewSeedTestIds.sheet)).toBeNull();
      expect(screen.getByTestId(recoverNewSeedTestIds.protect)).toBeVisible();

      rerenderWith({ showsDetail: true, suspendSheets: false });
      expect(screen.getByTestId(recoverNewSeedTestIds.sheet)).toBeVisible();
    });
  });

  it("asks to leave from the close button", () => {
    const { onClose } = renderPitch();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe("tracking", () => {
    it("sends each event of the tracking plan once, in order", () => {
      const { rerenderWith } = renderPitch({ funnel, showsDetail: true });
      showExplanation();
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
      rerenderWith({ funnel, showsDetail: true, suspendSheets: true });
      rerenderWith({ funnel, showsDetail: true, suspendSheets: false });
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.sheetStart));

      expect(sentInOrder()).toEqual([
        "onboarding_Ledger_Recover",
        "Page Karaoke Ledger Recover",
        "karaoke_advanced",
        "karaoke_advanced",
        "Page Ledger Recover Onboarding",
        "button_clicked",
        "Page Ledger Recover bottom sheet",
      ]);
    });

    it("sends the Recover page again for a second visit of the dialog", () => {
      renderPitch({ funnel, showsDetail: true });
      showExplanation();

      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
      const dialogClose = screen.getAllByRole("button", { name: "Close" }).at(-1);
      fireEvent.click(dialogClose as HTMLElement);
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));

      const sheetPages = jest
        .mocked(trackPage)
        .mock.calls.filter(([page]) => page.category === "Ledger Recover bottom sheet");
      expect(sheetPages).toHaveLength(2);
    });

    it("sends nothing without a tracked funnel", () => {
      renderPitch({ showsDetail: true });
      showExplanation();
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));

      expect(sentInOrder()).toEqual([]);
    });
  });
});

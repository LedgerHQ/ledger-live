import { DeviceModelId } from "@ledgerhq/devices";
import { act, renderHook } from "tests/testSetup";
import { urls } from "~/config/urls";
import i18n from "~/renderer/i18n/init";
import { track } from "@shared/analytics";
import { openURL } from "~/renderer/linking";
import useCounterfeitWarningDialogViewModel from "../useCounterfeitWarningDialogViewModel";
import { COUNTERFEIT_WARNING_BUTTON, COUNTERFEIT_WARNING_PAGE } from "../analytics";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

const defaultProps = {
  open: true,
  deviceModelId: DeviceModelId.nanoX,
  onProceed: jest.fn(),
  onDismiss: jest.fn(),
};

type ViewModelProps = Parameters<typeof useCounterfeitWarningDialogViewModel>[0];

const renderViewModel = (props: ViewModelProps = defaultProps) =>
  renderHook(() => useCounterfeitWarningDialogViewModel(props));

describe("useCounterfeitWarningDialogViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should track page_viewed once per open transition", () => {
    const { rerender } = renderHook(
      ({ open }) => useCounterfeitWarningDialogViewModel({ ...defaultProps, open }),
      {
        initialProps: { open: false },
      },
    );

    expect(track).not.toHaveBeenCalledWith("page_viewed", expect.anything());

    rerender({ open: true });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("page_viewed", {
      page: COUNTERFEIT_WARNING_PAGE,
      deviceModelId: DeviceModelId.nanoX,
      flow: "Onboarding",
    });

    rerender({ open: false });
    rerender({ open: true });
    expect(track).toHaveBeenCalledTimes(2);
  });

  it("should track continue setup and call onProceed", () => {
    const onProceed = jest.fn();
    const { result } = renderViewModel({ ...defaultProps, onProceed });

    act(() => {
      result.current.onProceed();
    });

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: COUNTERFEIT_WARNING_BUTTON.continueSetup,
      page: COUNTERFEIT_WARNING_PAGE,
      deviceModelId: DeviceModelId.nanoX,
      flow: "Onboarding",
    });
    expect(onProceed).toHaveBeenCalledTimes(1);
  });

  it("should open learn more URL and track learn more on secondary CTA", () => {
    const { result } = renderViewModel();

    act(() => {
      result.current.onLearnMore();
    });
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: COUNTERFEIT_WARNING_BUTTON.learnMore,
      page: COUNTERFEIT_WARNING_PAGE,
      deviceModelId: DeviceModelId.nanoX,
      flow: "Onboarding",
    });
    expect(openURL).toHaveBeenCalledWith(urls.genuineCheck);
  });

  it("should open body links without analytics", () => {
    const { result } = renderViewModel();

    act(() => {
      result.current.onLedgerComLink();
    });
    expect(openURL).toHaveBeenCalledWith(urls.ledger);

    act(() => {
      result.current.onResellerLink();
    });
    expect(openURL).toHaveBeenCalledWith(urls.ledgerReseller);
    expect(track).not.toHaveBeenCalledWith("button_clicked", {
      button: COUNTERFEIT_WARNING_BUTTON.learnMore,
      page: COUNTERFEIT_WARNING_PAGE,
    });
  });

  it("should track close and call onDismiss", () => {
    const onDismiss = jest.fn();
    const { result } = renderViewModel({ ...defaultProps, onDismiss });

    act(() => {
      result.current.onDismiss();
    });
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: COUNTERFEIT_WARNING_BUTTON.close,
      page: COUNTERFEIT_WARNING_PAGE,
      deviceModelId: DeviceModelId.nanoX,
      flow: "Onboarding",
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("should resolve copy from the counterfeit warning i18n keys", () => {
    const { result } = renderViewModel();

    expect(result.current.title).toBe(i18n.t("onboarding.counterfeitWarning.title"));
    expect(result.current.primaryCtaLabel).toBe(
      i18n.t("onboarding.counterfeitWarning.cta.primary"),
    );
    expect(result.current.secondaryCtaLabel).toBe(
      i18n.t("onboarding.counterfeitWarning.cta.secondary"),
    );
  });

  describe("while suspended", () => {
    it("should hide the dialog and show it again when it is no longer suspended", () => {
      const { result, rerender } = renderHook(
        ({ isSuspended }) => useCounterfeitWarningDialogViewModel({ ...defaultProps, isSuspended }),
        { initialProps: { isSuspended: true } },
      );

      expect(result.current.open).toBe(false);

      rerender({ isSuspended: false });

      expect(result.current.open).toBe(true);
    });

    it("should track page_viewed only once it is visible", () => {
      const { rerender } = renderHook(
        ({ isSuspended }) => useCounterfeitWarningDialogViewModel({ ...defaultProps, isSuspended }),
        { initialProps: { isSuspended: true } },
      );

      expect(track).not.toHaveBeenCalled();

      rerender({ isSuspended: false });

      expect(track).toHaveBeenCalledWith("page_viewed", expect.anything());
    });

    it("should track page_viewed only once across a suspension", () => {
      const { rerender } = renderHook(
        ({ isSuspended }) => useCounterfeitWarningDialogViewModel({ ...defaultProps, isSuspended }),
        { initialProps: { isSuspended: false } },
      );

      rerender({ isSuspended: true });
      rerender({ isSuspended: false });

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("page_viewed", expect.anything());
    });

    it("should track page_viewed only once when the host also closes it while suspended", () => {
      const { rerender } = renderHook(
        ({ open, isSuspended }) =>
          useCounterfeitWarningDialogViewModel({ ...defaultProps, open, isSuspended }),
        { initialProps: { open: true, isSuspended: false } },
      );

      rerender({ open: false, isSuspended: true });
      rerender({ open: true, isSuspended: false });

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("page_viewed", expect.anything());
    });

    it("should neither track close nor dismiss", () => {
      const onDismiss = jest.fn();
      const { result } = renderViewModel({ ...defaultProps, isSuspended: true, onDismiss });

      act(() => {
        result.current.onDismiss();
      });

      expect(track).not.toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: COUNTERFEIT_WARNING_BUTTON.close }),
      );
      expect(onDismiss).not.toHaveBeenCalled();
    });
  });
});

import React from "react";
import type { Account } from "@ledgerhq/types-live";
import type { AddAccountFlowProps } from "@features/flow-account-add";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { act, render, renderHook, screen, withFlagOverrides } from "tests/testSetup";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { addDiscoveredAccounts, syncDiscoveredAccounts } from "~/config/account-data-setup";
import { closeModal } from "~/renderer/actions/modals";
import { useExecutorDialogOpen } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useLLDCoinFamily } from "~/renderer/families";
import type { LLDCoinFamily } from "~/renderer/families/types";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import { ARB_ACCOUNT } from "../../__mocks__/accounts.mock";
import { arbitrumCurrency } from "../../__mocks__/useSelectAssetFlow.mock";
import { hasCurrencyRegionCheck } from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import { mockDomMeasurements } from "../../__tests__/shared";
import ModularDrawerAddAccountFlowManager from "../ModularDrawerAddAccountFlowManager";

type FlowProps = AddAccountFlowProps<unknown, string>;

const mockFlow = jest.fn<void, [FlowProps]>();
const mockFamily: { current: Partial<LLDCoinFamily<never, never, never, never>> } = {
  current: {},
};

jest.mock("@features/flow-account-add", () => ({
  AddAccount: (props: FlowProps) => {
    mockFlow(props);
    return <div data-testid="new-add-account-flow" />;
  },
}));

jest.mock("~/renderer/families", () => ({
  ...jest.requireActual("~/renderer/families"),
  useLLDCoinFamily: () => mockFamily.current,
}));

jest.mock("~/config/account-data-setup", () => ({
  ...jest.requireActual("~/config/account-data-setup"),
  addDiscoveredAccounts: jest.fn(),
  syncDiscoveredAccounts: jest.fn(),
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  __esModule: true,
  default: () => ({
    useHook: () => ({ device: { modelId: "stax" }, onResult: () => true, isLocked: false }),
    mapResult: () => ({ device: { deviceId: 123456 } }),
  }),
}));

jest.mock("~/renderer/bridge/cache", () => ({
  prepareCurrency: jest.fn().mockResolvedValue(null),
}));

jest.mock("~/renderer/drawers/Provider", () => ({
  __esModule: true,
  ...jest.requireActual("~/renderer/drawers/Provider"),
  setDrawer: jest.fn(),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

const SOURCE = "MADSource";

function setup(
  family: Partial<LLDCoinFamily<never, never, never, never>>,
  currency: CryptoCurrency = arbitrumCurrency,
  enabled = true,
  props: { onAccountSelected?: () => void } = {},
) {
  mockFamily.current = family;
  return render(<ModularDrawerAddAccountFlowManager currency={currency} {...props} />, {
    initialState: {
      settings: AFTER_ONBOARDING_STATE,
      modularDialog: { source: SOURCE, flow: "Add account" },
      ...withFlagOverrides({
        addAccountDeviceIntent: { enabled, params: { excludedCurrencyIds: [] } },
      }),
    },
  });
}

function flowProps(): FlowProps {
  const props = mockFlow.mock.lastCall?.[0];
  if (!props) throw new Error("The new Add Account flow is not mounted");
  return props;
}

function connectSessionDevice() {
  const connection = {
    compatDeviceId: "session-device",
    compatDeviceName: "Session Stax",
    compatDeviceWired: true,
    connectedDevice: { modelId: "stax", type: "USB" },
  } as unknown as DeviceConnectionResult;
  act(() => {
    flowProps().toDevice?.(connection);
  });
}

function selected() {
  return { descriptor: mockAddressAccountDescriptor(), context: undefined };
}

describe("a family's Add Account slot on the Device Intent executor", () => {
  beforeEach(async () => {
    await Promise.all(
      [arbitrumCurrency, ...["concordium", "canton_network"].map(getCryptoCurrencyById)].map(
        hasCurrencyRegionCheck,
      ),
    );
    mockDomMeasurements();
    mockFlow.mockReset();
    mockFamily.current = {};
    jest.mocked(setDrawer).mockReset();
    jest.mocked(addDiscoveredAccounts).mockReset().mockResolvedValue(undefined);
    jest
      .mocked(syncDiscoveredAccounts)
      .mockReset()
      .mockResolvedValue([ARB_ACCOUNT as Account]);
  });

  describe("its intro", () => {
    const Intro = ({ onAllow }: { onAllow: () => void; onCancel: () => void }) => (
      <button type="button" onClick={onAllow}>
        Allow intro
      </button>
    );

    it("is shown before the new flow mounts, and the new flow mounts once it is allowed", () => {
      setup({ addAccountFlow: { Intro } });

      expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
      act(() => {
        screen.getByRole("button", { name: "Allow intro" }).click();
      });

      expect(screen.getByTestId("new-add-account-flow")).toBeInTheDocument();
    });

    it("gives way to the family's custom manager when the flag is off", () => {
      const CustomManager = () => <div>custom manager</div>;
      setup(
        { ModularDrawerAddAccountFlowManager: CustomManager, addAccountFlow: { Intro } },
        arbitrumCurrency,
        false,
      );

      expect(screen.getByText("custom manager")).toBeInTheDocument();
      expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
    });

    it("does not replace the family's custom manager when the family has no slot", () => {
      const CustomManager = () => <div>custom manager</div>;
      setup({ ModularDrawerAddAccountFlowManager: CustomManager });

      expect(screen.getByText("custom manager")).toBeInTheDocument();
      expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
    });
  });

  it("passes the family's continue variant to the flow", () => {
    setup({ addAccountFlow: { continueVariant: "share-view-key" } });

    expect(flowProps().continueVariant).toBe("share-view-key");
  });

  describe("its onboarding", () => {
    const onboardingFamily = (needsOnboarding: boolean) => ({
      addAccountFlow: {
        onboarding: {
          modal: "MODAL_CONCORDIUM_ONBOARD_ACCOUNT" as const,
          gate: () => (needsOnboarding ? { type: "onboarding" as const } : null),
        },
      },
    });

    it("hands the selected accounts to the family modal instead of adding them", async () => {
      const rendered = setup(onboardingFamily(true), getCryptoCurrencyById("concordium"));
      const selection = selected();
      connectSessionDevice();

      await act(async () => {
        await flowProps().add([selection]);
      });
      act(() => {
        flowProps().onComplete([selection]);
      });

      expect(addDiscoveredAccounts).not.toHaveBeenCalled();
      expect(setDrawer).toHaveBeenCalled();
      expect(rendered.store.getState().modals.MODAL_CONCORDIUM_ONBOARD_ACCOUNT?.isOpened).toBe(
        true,
      );
    });

    it("reports no accounts added when it hands them to the family", async () => {
      setup(onboardingFamily(true), getCryptoCurrencyById("concordium"));
      const selection = selected();
      connectSessionDevice();

      let result: unknown;
      await act(async () => {
        result = await flowProps().add([selection]);
      });

      expect(result).toEqual({ added: 0 });
    });

    describe("with an onboarding step in the drawer", () => {
      const Step = ({
        selectedAccounts,
        sessionDevice,
        onComplete,
      }: {
        selectedAccounts: Account[];
        sessionDevice?: { deviceId: string };
        onComplete: (accounts: Account[]) => void;
      }) => (
        <button type="button" onClick={() => onComplete(selectedAccounts)}>
          {`Onboard ${selectedAccounts.length} on ${sessionDevice?.deviceId}`}
        </button>
      );
      const stepFamily = {
        addAccountFlow: {
          onboarding: {
            Step,
            gate: () => ({ type: "onboarding" as const }),
          },
        },
      };

      it("shows the step for the selected accounts instead of closing the drawer", async () => {
        setup(stepFamily, getCryptoCurrencyById("canton_network"));
        const selection = selected();
        connectSessionDevice();

        await act(async () => {
          await flowProps().add([selection]);
        });
        act(() => {
          flowProps().onComplete([selection]);
        });

        expect(screen.getByRole("button", { name: "Onboard 1 on session-device" })).toBeVisible();
        expect(setDrawer).not.toHaveBeenCalled();
        expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
      });

      it("moves on to the added accounts once the step completes", async () => {
        setup(stepFamily, getCryptoCurrencyById("canton_network"));
        const selection = selected();
        connectSessionDevice();
        await act(async () => {
          await flowProps().add([selection]);
        });
        act(() => {
          flowProps().onComplete([selection]);
        });

        act(() => {
          screen.getByRole("button", { name: "Onboard 1 on session-device" }).click();
        });

        expect(screen.queryByRole("button", { name: /^Onboard/ })).not.toBeInTheDocument();
      });
    });

    it("adds the accounts as usual when none needs onboarding", async () => {
      const rendered = setup(onboardingFamily(false), getCryptoCurrencyById("concordium"));
      const selection = selected();
      connectSessionDevice();

      await act(async () => {
        await flowProps().add([selection]);
      });

      expect(addDiscoveredAccounts).toHaveBeenCalledWith(
        [selection],
        expect.any(Function),
        expect.any(Function),
        [ARB_ACCOUNT],
      );
      expect(rendered.store.getState().modals.MODAL_CONCORDIUM_ONBOARD_ACCOUNT?.isOpened).toBe(
        undefined,
      );
    });

    it("does not open the modal when no device ran the scan", async () => {
      const selection = selected();
      const rendered = setup(onboardingFamily(true), getCryptoCurrencyById("concordium"));

      await expect(flowProps().add([selection])).rejects.toThrow("No device connected");

      expect(rendered.store.getState().modals.MODAL_CONCORDIUM_ONBOARD_ACCOUNT?.isOpened).toBe(
        undefined,
      );
    });

    it("targets the device the scan ran on, not the current one", async () => {
      const rendered = setup(onboardingFamily(true), getCryptoCurrencyById("concordium"));
      const selection = selected();
      connectSessionDevice();

      await act(async () => {
        await flowProps().add([selection]);
      });
      act(() => {
        flowProps().onComplete([selection]);
      });

      const modal = rendered.store.getState().modals.MODAL_CONCORDIUM_ONBOARD_ACCOUNT;
      expect(modal?.isOpened ? modal.data.sessionDevice : undefined).toEqual({
        deviceId: "session-device",
        deviceName: "Session Stax",
        modelId: "stax",
        wired: true,
      });
    });

    it("skips the modal when the drawer is gone before the accounts are synced", async () => {
      const rendered = setup(onboardingFamily(true), getCryptoCurrencyById("concordium"));
      const selection = selected();
      connectSessionDevice();

      await act(async () => {
        await flowProps().add([selection]);
      });
      rendered.unmount();
      act(() => {
        flowProps().onComplete([selection]);
      });

      expect(setDrawer).not.toHaveBeenCalled();
    });

    describe("when the flow started from an account selection", () => {
      async function handOff() {
        const onAccountSelected = jest.fn();
        const rendered = setup(onboardingFamily(true), getCryptoCurrencyById("concordium"), true, {
          onAccountSelected,
        });
        const selection = selected();
        connectSessionDevice();
        await act(async () => {
          await flowProps().add([selection]);
        });
        act(() => {
          flowProps().onComplete([selection]);
        });
        return { rendered, onAccountSelected };
      }

      it("shows the added accounts for the user to pick from once the modal adds them", async () => {
        const { rendered, onAccountSelected } = await handOff();
        const modal = rendered.store.getState().modals.MODAL_CONCORDIUM_ONBOARD_ACCOUNT;
        const onAccountsAdded = modal?.isOpened ? modal.data.onAccountsAdded : undefined;
        if (!onAccountsAdded) throw new Error("The onboarding modal did not get a continuation");

        act(() => {
          onAccountsAdded([ARB_ACCOUNT as Account]);
        });

        expect(setDrawer).not.toHaveBeenCalled();
        expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
        expect(onAccountSelected).not.toHaveBeenCalled();
      });

      it("keeps the drawer hidden behind the modal", async () => {
        const { result: drawerHidden } = renderHook(() => useExecutorDialogOpen());
        await handOff();

        act(() => flowProps().onPageVisibleChange?.(true));

        expect(drawerHidden.current).toBe(true);
      });

      it("closes the drawer when the modal is closed without adding the accounts", async () => {
        const { rendered } = await handOff();
        expect(setDrawer).not.toHaveBeenCalled();

        act(() => {
          rendered.store.dispatch(closeModal("MODAL_CONCORDIUM_ONBOARD_ACCOUNT"));
        });

        expect(setDrawer).toHaveBeenCalledTimes(1);
      });
    });
  });
});

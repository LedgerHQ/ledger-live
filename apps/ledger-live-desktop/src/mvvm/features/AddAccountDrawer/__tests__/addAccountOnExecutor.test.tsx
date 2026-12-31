import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import type { AddAccountFlowProps } from "@features/flow-account-add";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { track, trackPage } from "@shared/analytics";
import { connectAccounts } from "~/config/account-data-setup";
import { replaceAccounts } from "~/renderer/actions/accounts";
import { setDrawer } from "~/renderer/drawers/Provider";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import { importLLDCoinFamily } from "~/renderer/families";
import { hasCurrencyRegionCheck } from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import { ARB_ACCOUNT } from "../../__mocks__/accounts.mock";
import { arbitrumCurrency } from "../../__mocks__/useSelectAssetFlow.mock";
import { mockDomMeasurements } from "../../__tests__/shared";
import ModularDrawerAddAccountFlowManager from "../ModularDrawerAddAccountFlowManager";
import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

type FlowProps = AddAccountFlowProps<unknown, string>;

const mockFlow = jest.fn<void, [FlowProps]>();

jest.mock("@features/flow-account-add", () => ({
  AddAccount: (props: FlowProps) => {
    mockFlow(props);
    return <div data-testid="new-add-account-flow" />;
  },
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
  excludedCurrencyIds: string[] = [],
  enabled = true,
  currency: CryptoCurrency = arbitrumCurrency,
) {
  const rendered = render(<ModularDrawerAddAccountFlowManager currency={currency} />, {
    initialState: {
      settings: AFTER_ONBOARDING_STATE,
      modularDialog: { source: SOURCE, flow: "Add account" },
      ...withFlagOverrides({
        addAccountDeviceIntent: { enabled, params: { excludedCurrencyIds } },
      }),
    },
  });
  connectAccounts(rendered.store);
  return rendered;
}

function flowProps(): FlowProps {
  const props = mockFlow.mock.lastCall?.[0];
  if (!props) throw new Error("The new Add Account flow is not mounted");
  return props;
}

function holdArbitrumAccount(store: ReturnType<typeof setup>["store"]) {
  act(() => {
    store.dispatch(replaceAccounts([ARB_ACCOUNT as Account]));
  });
  return fromLegacyAccount(ARB_ACCOUNT as Account);
}

describe("ModularDrawerAddAccountFlowManager on the Device Intent Executor", () => {
  beforeEach(async () => {
    mockDomMeasurements();
    await Promise.all([
      importLLDCoinFamily("evm"),
      ...[arbitrumCurrency, getCryptoCurrencyById("hedera")].map(hasCurrencyRegionCheck),
    ]);
    mockFlow.mockReset();
    jest.mocked(track).mockReset();
    jest.mocked(trackPage).mockReset();
    jest.mocked(setDrawer).mockReset();
  });

  it("mounts the new flow with the caller, the currency and the app's account data", () => {
    setup();

    expect(screen.getByTestId("new-add-account-flow")).toBeInTheDocument();
    const props = flowProps();
    expect(props.currency.id).toBe("arbitrum");
    expect(props.sourceFlow).toBe(SOURCE);
    expect(props.isToken).toBe(false);
    expect(props.device).toEqual({ inline: false });
    expect(props.lock).toBeDefined();
    expect(props.scanRules).toBeDefined();
    expect(props.deviceConnectionParams).toBeUndefined();
  });

  it("does not run the legacy device connection or scan", () => {
    setup();

    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: "device connection" }),
      expect.anything(),
    );
  });

  it.each([
    ["the flag is off", [], false],
    ["the currency is excluded", ["arbitrum"], true],
  ])("keeps the legacy flow when %s", (_, excludedCurrencyIds, enabled) => {
    setup(excludedCurrencyIds, enabled);

    expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "device connection",
        props: expect.objectContaining({ addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW }),
      }),
      expect.anything(),
    );
  });

  it("keeps the legacy flow for a family that only supports it", async () => {
    await importLLDCoinFamily("hedera");

    setup([], true, getCryptoCurrencyById("hedera"));

    expect(screen.queryByTestId("new-add-account-flow")).not.toBeInTheDocument();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "device connection",
        props: expect.objectContaining({ addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW }),
      }),
      expect.anything(),
    );
  });

  it("shows the added accounts, tagged with the new flow", async () => {
    const { store } = setup();
    const descriptor = holdArbitrumAccount(store);

    act(() => flowProps().onComplete([{ descriptor }]));

    await waitFor(() =>
      expect(screen.getByText(/account added to your portfolio/i)).toBeInTheDocument(),
    );
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "add account success",
        props: expect.objectContaining({ addAccountFlow: NEW_ADD_ACCOUNT_FLOW }),
      }),
      expect.anything(),
    );
  });

  it("opens the warning screen with the account the wallet already holds empty", async () => {
    const { store } = setup();
    const descriptor = holdArbitrumAccount(store);

    act(() => flowProps().onAlreadyEmpty?.(descriptor));

    await waitFor(() => expect(screen.getByTestId("accounts-added-title")).toBeInTheDocument());
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "cant add new account",
        props: expect.objectContaining({
          reason: "ALREADY_EMPTY_ACCOUNT",
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        }),
      }),
      expect.anything(),
    );
  });

  it("opens the warning screen for an empty scan and tracks why", async () => {
    setup();

    act(() => flowProps().onCannotAdd?.("No accounts to add", "NO_ASSOCIATED_ACCOUNTS"));

    await waitFor(() =>
      expect(screen.getByText("We couldn't add a new Arbitrum account")).toBeInTheDocument(),
    );
    expect(screen.getByText("No accounts to add")).toBeInTheDocument();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "cant add new account",
        props: expect.objectContaining({
          reason: "NO_ASSOCIATED_ACCOUNTS",
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        }),
      }),
      expect.anything(),
    );
  });

  it("opens the warning screen for a failed scan without tracking the cannot add page", async () => {
    setup();

    act(() => flowProps().onCannotAdd?.("The scan could not finish"));

    await waitFor(() => expect(screen.getByText("The scan could not finish")).toBeInTheDocument());
    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: "cant add new account" }),
      expect.anything(),
    );
  });

  it("lets the step scroll so the actions stay reachable", () => {
    setup();

    expect(screen.getByTestId("new-add-account-flow").parentElement).toHaveClass("overflow-y-auto");
  });

  it("describes a connection to the flow as a model and a transport", () => {
    setup();

    const toDevice = flowProps().toDevice;

    expect(
      toDevice?.({
        connectedDevice: { modelId: "stax", type: "USB" },
      } as unknown as Parameters<NonNullable<typeof toDevice>>[0]),
    ).toEqual({ modelId: "stax", transport: "usb" });
  });

  it("closes the drawer when the user leaves the flow", () => {
    setup();

    act(() => flowProps().onCancel());

    expect(setDrawer).toHaveBeenCalledTimes(1);
  });

  it("does not close the drawer again once the flow was removed", async () => {
    const { unmount } = setup();
    const { onCancel } = flowProps();

    unmount();
    onCancel();

    expect(setDrawer).not.toHaveBeenCalled();
  });
});

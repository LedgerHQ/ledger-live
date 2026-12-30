import React, { Suspense } from "react";
import { delay, http, HttpResponse } from "msw";
import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { server } from "tests/server";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import { setDrawer } from "~/renderer/drawers/Provider";
import { importLLDCoinFamily } from "~/renderer/families";
import { hasCurrencyRegionCheck } from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import CurrencyRegionRestrictedDialog from "LLD/features/CurrencyRegionRestrictedDialog";
import ModularDrawerAddAccountFlowManager from "../ModularDrawerAddAccountFlowManager";

jest.mock("@features/flow-account-add", () => ({
  AddAccount: () => <div data-testid="executor-connect-step" />,
}));

jest.mock("../screens/ConnectYourDevice", () => ({
  __esModule: true,
  default: () => <div data-testid="connect-your-device" />,
}));

jest.mock("~/renderer/drawers/Provider", () => ({
  __esModule: true,
  ...jest.requireActual("~/renderer/drawers/Provider"),
  setDrawer: jest.fn(),
}));

const adi = getCryptoCurrencyById("adi");
const ethereum = getCryptoCurrencyById("ethereum");
const explorerProbe = "*/api/v2/config/backend-version";
const rpcUri = evmDefaults.adi.node.type === "external" ? evmDefaults.adi.node.uri : "";
const adiChainId = `0x${evmDefaults.adi.chainId.toString(16)}`;

const status = (code: number) => () => new HttpResponse(null, { status: code });
const rpcAnswers = () => HttpResponse.json({ jsonrpc: "2.0", id: 1, result: adiChainId });

let adiRequests: string[] = [];

function mockAdi(
  explorer: () => Response | Promise<Response>,
  rpc: () => Response | Promise<Response>,
) {
  server.use(
    http.get(explorerProbe, ({ request }) => {
      adiRequests.push(request.url);
      return explorer();
    }),
    http.post(rpcUri, ({ request }) => {
      adiRequests.push(request.url);
      return rpc();
    }),
  );
}

function setup(currency = adi, onExecutor = false) {
  return render(
    <>
      <ModularDrawerAddAccountFlowManager currency={currency} />
      <CurrencyRegionRestrictedDialog />
    </>,
    {
      initialState: {
        settings: AFTER_ONBOARDING_STATE,
        ...withFlagOverrides({
          addAccountDeviceIntent: { enabled: onExecutor, params: { excludedCurrencyIds: [] } },
        }),
      },
    },
  );
}

describe("add account region gate", () => {
  beforeEach(async () => {
    await Promise.all([
      importLLDCoinFamily("evm"),
      hasCurrencyRegionCheck(adi),
      hasCurrencyRegionCheck(ethereum),
    ]);
    adiRequests = [];
    jest.mocked(setDrawer).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ["legacy", false],
    ["executor", true],
  ])(
    "blocks a restricted region on the %s path before the device step",
    async (_path, onExecutor) => {
      mockAdi(status(403), rpcAnswers);

      setup(adi, onExecutor);

      expect(screen.getByTestId("add-account-region-check")).toBeVisible();
      await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());
      expect(
        screen.getByText(
          "ADI can't be reached from your region or network, so you can't add an ADI account right now.",
        ),
      ).toBeVisible();
      expect(setDrawer).toHaveBeenCalledWith();
      expect(screen.queryByTestId("connect-your-device")).not.toBeInTheDocument();
      expect(screen.queryByTestId("executor-connect-step")).not.toBeInTheDocument();
      expect(screen.queryByTestId("add-account-region-check")).not.toBeInTheDocument();
    },
  );

  it("continues to the device step when the explorer answers", async () => {
    mockAdi(status(200), rpcAnswers);

    setup();

    expect(await screen.findByTestId("connect-your-device")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setDrawer).not.toHaveBeenCalled();
  });

  it("continues to the executor step when the explorer answers", async () => {
    mockAdi(status(200), rpcAnswers);

    setup(adi, true);

    expect(await screen.findByTestId("executor-connect-step")).toBeVisible();
  });

  it("continues when the explorer and the rpc both fail", async () => {
    mockAdi(status(500), status(500));

    setup();

    expect(await screen.findByTestId("connect-your-device")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("continues when the explorer does not answer within the probe timeout", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    mockAdi(async () => {
      await delay("infinite");
      return status(200)();
    }, status(500));

    setup();
    expect(screen.getByTestId("add-account-region-check")).toBeVisible();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_500);
    });

    expect(await screen.findByTestId("connect-your-device")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ignores a restricted result that arrives after the currency changed", async () => {
    mockAdi(async () => {
      await delay(300);
      return status(403)();
    }, rpcAnswers);

    const { rerender } = setup();
    expect(screen.getByTestId("add-account-region-check")).toBeVisible();
    rerender(
      <>
        <ModularDrawerAddAccountFlowManager currency={ethereum} />
        <CurrencyRegionRestrictedDialog />
      </>,
    );

    await waitFor(() => expect(adiRequests.some(url => url.startsWith(rpcUri))).toBe(true));
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setDrawer).not.toHaveBeenCalled();
    expect(screen.getByTestId("connect-your-device")).toBeVisible();
  });

  it("shows no loader and sends no request to the ADI hosts for another currency", () => {
    mockAdi(status(403), rpcAnswers);

    setup(ethereum);

    expect(screen.getByTestId("connect-your-device")).toBeVisible();
    expect(screen.queryByTestId("add-account-region-check")).not.toBeInTheDocument();
    expect(adiRequests).toEqual([]);
  });

  it("waits for the currency's bridge on its first add account, then mounts the flow", async () => {
    mockAdi(status(403), rpcAnswers);

    // The drawer's Suspense boundary holds the manager while it waits.
    render(
      <Suspense fallback={<div data-testid="drawer-loading" />}>
        <ModularDrawerAddAccountFlowManager currency={getCryptoCurrencyById("polygon")} />
      </Suspense>,
      { initialState: { settings: AFTER_ONBOARDING_STATE } },
    );

    expect(screen.getByTestId("drawer-loading")).toBeInTheDocument();
    expect(await screen.findByTestId("connect-your-device")).toBeVisible();
    expect(screen.queryByTestId("add-account-region-check")).not.toBeInTheDocument();
    expect(adiRequests).toEqual([]);
  });
});

import { act, renderHook, waitFor } from "@testing-library/react";
import { mockAccountExistence } from "@domain/entity-account-existence/schema.mock";
import { mockAccountGate } from "@domain/entity-account-gate/schema.mock";
import { track, trackPage } from "@shared/analytics";
import { setOperationSink } from "@shared/observability-operations";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  makeReceiveTestStore,
  receiveTestWrapper,
  testAccountUUID,
  testReceive,
} from "../../__tests__/receiveTestStore";
import { useReceiveAddressHeader } from "./useReceiveAddressHeader";
import { useReceiveAddressViewModel } from "./useReceiveAddressViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), trackPage: jest.fn() }));

jest.mock("./useReceiveAddressHeader", () => {
  const actual = jest.requireActual("./useReceiveAddressHeader");
  return { ...actual, useReceiveAddressHeader: jest.fn(actual.useReceiveAddressHeader) };
});

const ETH = CryptoOrTokenCurrencyIdSchema.parse("ethereum");

const renderViewModel = (
  store = makeReceiveTestStore(),
  props: Partial<Parameters<typeof useReceiveAddressViewModel>[0]> = {},
) =>
  renderHook(
    () =>
      useReceiveAddressViewModel({
        accountUUID: testAccountUUID,
        assetId: ETH,
        onClose: jest.fn(),
        ...props,
      }),
    { wrapper: receiveTestWrapper(store) },
  );

describe("useReceiveAddressViewModel", () => {
  beforeEach(() => jest.mocked(trackPage).mockClear());

  it("should track the dialog's close on the panel it is closed from", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      { wrapper: receiveTestWrapper() },
    );
    await waitFor(() => expect(result.current.address).toBeDefined());

    act(() => result.current.helpCard.onPress());
    act(() => result.current.onClose());

    expect(track).toHaveBeenLastCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "close", page: "Receive - Help" }),
    );
  });

  it("should send the confirmation page once shown, and again once the help no longer covers it", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      { wrapper: receiveTestWrapper() },
    );
    const confirmationPages = () =>
      jest
        .mocked(trackPage)
        .mock.calls.filter(([{ category }]) => category === "Receive - Confirmation");
    await waitFor(() => expect(confirmationPages()).toHaveLength(1));

    act(() => result.current.helpCard.onPress());
    expect(confirmationPages()).toHaveLength(1);
    act(() => result.current.helpPanel?.onClose());

    expect(confirmationPages()).toHaveLength(2);
  });

  it("should send the gate page, not the confirmation page, while a gate covers the address", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      {
        wrapper: receiveTestWrapper(
          makeReceiveTestStore({
            accountGate: async () => mockAccountGate({ gate: { type: "onboarding" } }),
          }),
        ),
      },
    );

    await waitFor(() => expect(result.current.gate?.type).toBe("onboarding"));

    const pages = jest.mocked(trackPage).mock.calls.map(([{ category }]) => category);
    expect(pages).toEqual(["Receive - Onboarding Required"]);
  });

  it("should show the address read even when the asset metadata is unknown", async () => {
    const { useReceiveAddressHeader: actualHeader } = jest.requireActual(
      "./useReceiveAddressHeader",
    );
    jest.mocked(useReceiveAddressHeader).mockImplementation(assetId => ({
      ...actualHeader(assetId),
      data: undefined,
    }));

    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      { wrapper: receiveTestWrapper() },
    );

    await waitFor(() => expect(result.current.address?.value).toBe(testReceive.address));
    expect(result.current.address?.assetIcon).toBeUndefined();
  });

  it("should hide the address while the asset metadata loads, until the accountExistence it asks for is read", async () => {
    const { useReceiveAddressHeader: actualHeader } = jest.requireActual(
      "./useReceiveAddressHeader",
    );
    let isAssetLoading = true;
    jest.mocked(useReceiveAddressHeader).mockImplementation(assetId => {
      const header = actualHeader(assetId);
      return isAssetLoading ? { ...header, asset: undefined, isAssetLoading } : header;
    });
    const receive = jest.fn(async () => testReceive);
    const accountExistence = jest.fn(async () => mockAccountExistence());
    const readsAccountExistence = () => ({ readsAccountExistence: true });
    const { result, rerender } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
          getFamilyConfig: isAssetLoading ? undefined : readsAccountExistence,
        }),
      { wrapper: receiveTestWrapper(makeReceiveTestStore({ receive, accountExistence })) },
    );

    await waitFor(() => expect(receive).toHaveBeenCalled());
    await act(async () => {});
    expect(result.current.address).toBeUndefined();
    expect(accountExistence).not.toHaveBeenCalled();

    isAssetLoading = false;
    rerender();
    await waitFor(() => expect(result.current.address).toBeDefined());
    expect(accountExistence).toHaveBeenCalledTimes(1);
  });

  it("should list the notices", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
          getFamilyConfig: () => ({ notices: ["utxo"] }),
        }),
      { wrapper: receiveTestWrapper() },
    );

    await waitFor(() => expect(result.current.notices.map(notice => notice.id)).toEqual(["utxo"]));
  });

  it("should read no accountExistence for a family that does not ask for it", async () => {
    const accountExistence = jest.fn(async () => mockAccountExistence());
    const getFamilyConfig = jest.fn(() => ({ notices: ["utxo" as const] }));
    const { result } = renderViewModel(makeReceiveTestStore({ accountExistence }), {
      getFamilyConfig,
    });

    await waitFor(() => expect(result.current.notices.map(notice => notice.id)).toEqual(["utxo"]));
    await waitFor(() => expect(result.current.address).toBeDefined());

    expect(accountExistence).not.toHaveBeenCalled();
    expect(getFamilyConfig).toHaveBeenLastCalledWith(
      expect.objectContaining({ accountExistence: undefined }),
    );
  });

  it("should hand the family the accountExistence it asks for", async () => {
    const accountExistence = jest.fn(async () => mockAccountExistence({ used: false }));
    const getFamilyConfig = jest.fn(
      ({ accountExistence: existence }: { accountExistence?: { used: boolean } }) => ({
        readsAccountExistence: true,
        notices: existence?.used === false ? ["tronInactiveAccount" as const] : [],
      }),
    );
    const { result } = renderViewModel(makeReceiveTestStore({ accountExistence }), {
      getFamilyConfig,
    });

    await waitFor(() =>
      expect(result.current.notices.map(notice => notice.id)).toEqual(["tronInactiveAccount"]),
    );
    expect(accountExistence).toHaveBeenCalledTimes(1);
    expect(getFamilyConfig).toHaveBeenLastCalledWith(
      expect.objectContaining({ accountExistence: { used: false } }),
    );
  });

  it("should show the address only once the accountExistence it asks for is read", async () => {
    let answer: (existence: ReturnType<typeof mockAccountExistence>) => void = () => {};
    const accountExistence = jest.fn(
      () =>
        new Promise<ReturnType<typeof mockAccountExistence>>(resolve => {
          answer = resolve;
        }),
    );
    const { result } = renderViewModel(makeReceiveTestStore({ accountExistence }), {
      getFamilyConfig: () => ({ readsAccountExistence: true }),
    });

    await waitFor(() => expect(accountExistence).toHaveBeenCalled());
    expect(result.current.address).toBeUndefined();

    act(() => answer(mockAccountExistence()));
    await waitFor(() => expect(result.current.address).toBeDefined());
  });

  it("should fail on an accountExistence read error, then show the address and its notice on retry", async () => {
    const accountExistence = jest
      .fn<Promise<ReturnType<typeof mockAccountExistence>>, []>()
      .mockRejectedValueOnce(new Error("sync failed"))
      .mockResolvedValue(mockAccountExistence({ used: false }));
    const { result } = renderViewModel(makeReceiveTestStore({ accountExistence }), {
      getFamilyConfig: ({ accountExistence: existence }) => ({
        readsAccountExistence: true,
        notices: existence?.used === false ? ["tronInactiveAccount" as const] : [],
      }),
    });

    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.address).toBeUndefined();

    act(() => result.current.error?.onRetry());
    await waitFor(() => expect(result.current.address).toBeDefined());
    expect(result.current.notices.map(notice => notice.id)).toEqual(["tronInactiveAccount"]);
  });

  it("should show the service incident before the address, until the user continues", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
          serviceIncidents: [
            { title: "Ethereum degraded", description: [{ text: "Investigating" }] },
          ],
        }),
      { wrapper: receiveTestWrapper() },
    );

    expect(result.current.serviceStatus).toEqual(
      expect.objectContaining({
        title: "Ethereum degraded",
        description: [{ text: "Investigating" }],
      }),
    );

    act(() => result.current.serviceStatus?.onContinue());

    expect(result.current.serviceStatus).toBeUndefined();
    await waitFor(() => expect(result.current.address).toBeDefined());
  });

  it("should open the support articles in the user's language", () => {
    const openExternal = jest.fn();
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      {
        wrapper: receiveTestWrapper(makeReceiveTestStore(), {
          openExternal,
          localization: { currentLanguage: "fr", defaultLanguage: "en", languages: { fr: "fr" } },
        }),
      },
    );

    act(() => result.current.helpCard.onPress());
    act(() => result.current.helpPanel?.questions[1].onPress());

    expect(openExternal).toHaveBeenCalledWith(
      "https://support.ledger.com/fr/article/4404389453841-zd",
    );
  });

  it("should record the gate page only once the help no longer covers it", async () => {
    const { result } = renderHook(
      () =>
        useReceiveAddressViewModel({
          accountUUID: testAccountUUID,
          assetId: ETH,
          onClose: jest.fn(),
        }),
      {
        wrapper: receiveTestWrapper(
          makeReceiveTestStore({
            accountGate: async () => mockAccountGate({ gate: { type: "onboarding" } }),
          }),
        ),
      },
    );
    act(() => result.current.helpCard.onPress());
    await waitFor(() => expect(result.current.gate?.type).toBe("onboarding"));

    const gatePage = expect.objectContaining({ category: "Receive - Onboarding Required" });
    expect(trackPage).not.toHaveBeenCalledWith(gatePage);
    act(() => result.current.helpPanel?.onClose());
    expect(trackPage).toHaveBeenCalledWith(gatePage);
  });

  describe("receive_address operation", () => {
    const sink = { isRecording: () => true, start: jest.fn(), succeed: jest.fn(), fail: jest.fn() };
    const OPERATION = "receive_address";

    beforeEach(() => {
      jest.clearAllMocks();
      setOperationSink(sink);
    });

    afterEach(() => {
      setOperationSink(null);
    });

    it("should not fail on the last accountExistence error when the screen opens again", async () => {
      const accountExistence = jest
        .fn<Promise<ReturnType<typeof mockAccountExistence>>, []>()
        .mockRejectedValueOnce(new Error("sync failed"))
        .mockResolvedValue(mockAccountExistence());
      const store = makeReceiveTestStore({ accountExistence });
      const props = { getFamilyConfig: () => ({ readsAccountExistence: true }) };
      const first = renderViewModel(store, props);
      await waitFor(() => expect(first.result.current.error).toBeDefined());
      first.unmount();
      sink.fail.mockClear();

      const { result } = renderViewModel(store, props);
      await waitFor(() => expect(result.current.address).toBeDefined());

      expect(sink.fail).not.toHaveBeenCalled();
    });

    it("should succeed with the asset, its network and the source once the address shows", async () => {
      const { result } = renderViewModel(undefined, { source: "portfolio" });

      await waitFor(() => expect(result.current.address).toBeDefined());

      expect(sink.succeed).toHaveBeenCalledWith(OPERATION, undefined, {
        currency_id: "ethereum",
        network_id: "ethereum",
        source: "portfolio",
        attempt: 1,
      });
    });

    it("should fail as an error on a read error, then succeed on the retry's attempt", async () => {
      const readReceive = jest
        .fn<Promise<typeof testReceive>, []>()
        .mockRejectedValueOnce(Object.assign(new Error("sync failed"), { name: "NetworkDown" }))
        .mockResolvedValue(testReceive);
      const { result } = renderViewModel(makeReceiveTestStore({ receive: readReceive }));
      await waitFor(() => expect(result.current.error).toBeDefined());

      expect(sink.fail).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        "ERROR",
        expect.objectContaining({ attempt: 1, error_name: "NetworkDown" }),
      );

      act(() => result.current.error?.onRetry());
      await waitFor(() => expect(result.current.address).toBeDefined());

      expect(sink.start).toHaveBeenLastCalledWith(
        OPERATION,
        undefined,
        expect.objectContaining({ attempt: 2 }),
      );
      expect(sink.succeed).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        expect.objectContaining({ attempt: 2 }),
      );
    });

    it("should succeed as onboarding required once the gate shows", async () => {
      const { result } = renderViewModel(
        makeReceiveTestStore({
          accountGate: async () => mockAccountGate({ gate: { type: "onboarding" } }),
        }),
      );

      await waitFor(() => expect(result.current.gate?.type).toBe("onboarding"));

      expect(sink.succeed).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        expect.objectContaining({ outcome: "onboarding_required" }),
      );
    });

    it("should succeed as sanctioned when the address is listed", async () => {
      const { result } = renderViewModel(undefined, {
        checkAddressSanctioned: async () => true,
      });

      await waitFor(() => expect(result.current.sanctioned).toBeDefined());

      expect(sink.succeed).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        expect.objectContaining({ outcome: "sanctioned" }),
      );
    });

    it("should wait for the user to continue past a service incident, then succeed with it", async () => {
      const { result } = renderViewModel(undefined, {
        serviceIncidents: [
          { title: "Ethereum degraded", description: [{ text: "Investigating" }] },
        ],
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(sink.succeed).not.toHaveBeenCalled();

      act(() => result.current.serviceStatus?.onContinue());

      expect(sink.succeed).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        expect.objectContaining({ service_incident: true }),
      );
    });

    it("should wait for the help panel opened over the loading address to close", async () => {
      const { result } = renderViewModel();
      act(() => result.current.helpCard.onPress());
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(sink.succeed).not.toHaveBeenCalled();

      act(() => result.current.helpPanel?.onClose());

      expect(sink.succeed).toHaveBeenCalledTimes(1);
    });

    it("should send no service_incident attribute without an incident", async () => {
      const { result } = renderViewModel();

      await waitFor(() => expect(result.current.address).toBeDefined());

      expect(sink.succeed.mock.calls[0][2]).not.toHaveProperty("service_incident");
    });

    it("should be abandoned when the screen unmounts while loading", () => {
      const { result, unmount } = renderViewModel();
      expect(result.current.isLoading).toBe(true);

      unmount();

      expect(sink.fail).toHaveBeenCalledWith(
        OPERATION,
        undefined,
        "ABANDONED",
        expect.objectContaining({ attempt: 1, trigger: "unmount" }),
      );
      expect(sink.succeed).not.toHaveBeenCalled();
    });
  });
});

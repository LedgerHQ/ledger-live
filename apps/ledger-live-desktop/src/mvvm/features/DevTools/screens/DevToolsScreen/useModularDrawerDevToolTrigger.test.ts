import { act, renderHook } from "tests/testSetup";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { useModularDrawerDevToolTrigger } from "./useModularDrawerDevToolTrigger";

const mockOpenAssetFlow = jest.fn();
const mockOpenAssetAndAccount = jest.fn();
const mockUseOpenAssetFlow = jest.fn();

jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetFlow", () => ({
  useOpenAssetFlow: (...args: unknown[]) => {
    mockUseOpenAssetFlow(...args);
    return { openAssetFlow: mockOpenAssetFlow };
  },
}));

jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetAndAccount", () => ({
  useOpenAssetAndAccount: () => ({ openAssetAndAccount: mockOpenAssetAndAccount }),
}));

const elements = {
  assetsLeft: "undefined",
  assetsRight: "balance",
  networksLeft: "numberOfAccounts",
  networksRight: "balance",
} as const;

const expectedConfiguration = {
  assets: { leftElement: "undefined", rightElement: "balance" },
  networks: { leftElement: "numberOfAccounts", rightElement: "balance" },
};

type Controls = ReturnType<typeof useModularDrawerDevToolTrigger>["controls"];

const findToggle = (controls: Controls, id: string) => {
  const control = controls.find(candidate => candidate.id === id);
  if (control?.kind !== "toggle") throw new Error(`No toggle control ${id}`);
  return control;
};

const findChoice = (controls: Controls, id: string) => {
  const control = controls.find(candidate => candidate.id === id);
  if (control?.kind !== "choice") throw new Error(`No choice control ${id}`);
  return control;
};

describe("useModularDrawerDevToolTrigger", () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the asset flow from Add Account with the picked elements", () => {
    const { result } = renderHook(() => useModularDrawerDevToolTrigger());

    act(() => result.current.actions[0].run(elements));

    expect(mockUseOpenAssetFlow).toHaveBeenLastCalledWith(
      { location: ModularDrawerLocation.ADD_ACCOUNT },
      "receive",
      undefined,
    );
    expect(mockOpenAssetFlow).toHaveBeenCalledWith(expectedConfiguration);
  });

  it("reopens the receive modal when the toggle is on", () => {
    const { result } = renderHook(() => useModularDrawerDevToolTrigger());
    const toggle = findToggle(result.current.controls, "reopen-receive");

    act(() => toggle.onChange(true));

    expect(mockUseOpenAssetFlow).toHaveBeenLastCalledWith(
      { location: ModularDrawerLocation.ADD_ACCOUNT },
      "receive",
      "MODAL_RECEIVE",
    );
  });

  it("opens the asset and account flow for a live app and records the dev tool source", () => {
    const { result, store } = renderHook(() => useModularDrawerDevToolTrigger());
    act(() =>
      findChoice(result.current.controls, "location").onChange(ModularDrawerLocation.LIVE_APP),
    );

    act(() => result.current.actions[0].run(elements));

    expect(mockUseOpenAssetFlow).toHaveBeenLastCalledWith(
      { location: ModularDrawerLocation.LIVE_APP, liveAppId: "earn" },
      "receive",
      undefined,
    );
    expect(mockOpenAssetAndAccount).toHaveBeenCalledWith({
      drawerConfiguration: expectedConfiguration,
    });
    expect(store.getState().modularDialog).toMatchObject({ flow: "Dev Tool", source: "Dev Tool" });
  });

  it("opens the duplicates debug flow with no elements", () => {
    const { result, store } = renderHook(() => useModularDrawerDevToolTrigger());

    act(() => result.current.actions[1].run(elements));

    expect(store.getState().modularDialog.isDebuggingDuplicates).toBe(true);
    expect(mockOpenAssetFlow).toHaveBeenCalledWith({
      assets: { leftElement: "undefined", rightElement: "undefined" },
      networks: { leftElement: "undefined", rightElement: "undefined" },
    });
  });
});

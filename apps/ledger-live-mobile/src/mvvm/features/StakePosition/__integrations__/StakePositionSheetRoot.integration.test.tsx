import React from "react";
import { NavigationContainerRefContext } from "@react-navigation/native";
import {
  abandonStakePosition,
  useShownStakePosition,
  useStakePositionRequester,
  type StakePositionOpenResult,
} from "@features/flow-stake-position";
import { act, render, renderHook } from "@tests/test-renderer";
import { StakePositionSheetRoot } from "..";
import { useStakePositionSheetRootViewModel } from "../components/StakePositionSheetRoot/useStakePositionSheetRootViewModel";

// The sheet of a family needs a wallet account: the host view is tested on its own.
jest.mock("../components/StakePositionRequestSheet", () => {
  const { Text: MockText } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    StakePositionRequestSheet: ({ request, phase }: { request: { id: number }; phase: string }) => (
      <MockText>{`sheet ${request.id} ${phase}`}</MockText>
    ),
  };
});

const INPUT = { accountId: "account-id", positionId: "stake-account-address" };

function navigationAt(routeKey: () => string) {
  let onState: (() => void) | undefined;
  const remove = jest.fn();
  const navigation = {
    getCurrentRoute: () => ({ key: routeKey() }),
    addListener: jest.fn((_event: string, listener: () => void) => {
      onState = listener;
      return remove;
    }),
  };
  return { navigation, remove, emitState: () => onState?.() };
}

function openRequest() {
  const requester = renderHook(() => useStakePositionRequester("earn"));
  let answer!: Promise<StakePositionOpenResult>;
  act(() => {
    answer = requester.result.current(INPUT);
  });
  return { answer, requester };
}

describe("StakePositionSheetRoot", () => {
  afterEach(() => {
    const { result, unmount } = renderHook(() => useShownStakePosition());
    const id = result.current.request?.id;
    if (id !== undefined) act(() => abandonStakePosition(id));
    unmount();
  });

  describe("view model", () => {
    it("should show nothing while no request is open", () => {
      const { result } = renderHook(() => useStakePositionSheetRootViewModel());

      expect(result.current).toEqual({ request: null, phase: "closed" });
    });

    it("should show the request of any origin", () => {
      const { result } = renderHook(() => useStakePositionSheetRootViewModel());

      openRequest();

      expect(result.current).toMatchObject({
        request: { ...INPUT, origin: "earn" },
        phase: "open",
      });
    });

    it("should dismiss the request when another screen is focused", async () => {
      let routeKey = "Earn-1";
      const { navigation, emitState } = navigationAt(() => routeKey);
      const view = renderHook(() => useStakePositionSheetRootViewModel(), {
        wrapper: ({ children }) => (
          <NavigationContainerRefContext.Provider value={navigation as never}>
            {children}
          </NavigationContainerRefContext.Provider>
        ),
      });
      const { answer } = openRequest();

      routeKey = "MyLedger-1";
      act(() => emitState());

      await expect(answer).resolves.toEqual({ action: null });
      view.unmount();
    });

    it("should keep the request while the focused screen stays the same", () => {
      const { navigation, emitState } = navigationAt(() => "Earn-1");
      const view = renderHook(() => useStakePositionSheetRootViewModel(), {
        wrapper: ({ children }) => (
          <NavigationContainerRefContext.Provider value={navigation as never}>
            {children}
          </NavigationContainerRefContext.Provider>
        ),
      });
      openRequest();

      act(() => emitState());

      expect(view.result.current.phase).toBe("open");
    });

    it("should stop listening to the navigation when the request leaves", () => {
      const { navigation, remove } = navigationAt(() => "Earn-1");
      const view = renderHook(() => useStakePositionSheetRootViewModel(), {
        wrapper: ({ children }) => (
          <NavigationContainerRefContext.Provider value={navigation as never}>
            {children}
          </NavigationContainerRefContext.Provider>
        ),
      });
      openRequest();

      view.unmount();

      expect(remove).toHaveBeenCalled();
    });
  });

  describe("view", () => {
    it("should render nothing while no request is open", () => {
      const view = render(<StakePositionSheetRoot />);

      expect(view.queryByText(/^sheet/)).toBeNull();
    });

    it("should render the sheet of the request, keyed by its id", () => {
      const view = render(<StakePositionSheetRoot />);

      openRequest();

      expect(view.getByText(/^sheet \d+ open$/)).toBeTruthy();
    });
  });
});

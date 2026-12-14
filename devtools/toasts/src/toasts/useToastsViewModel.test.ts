import { toast } from "@ledgerhq/lumen-ui-react";
import { renderHook } from "@testing-library/react";
import { useToastsViewModel } from "./useToastsViewModel";
import type { ToastsToolProps } from "../types";

jest.mock("@ledgerhq/lumen-ui-react", () => ({
  toast: { dismissAll: jest.fn() },
}));

const props: ToastsToolProps = { broadcast: { onShow: jest.fn(), unavailableReason: null } };

describe("useToastsViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("groups the cases, with the transaction case wired to the app callback", () => {
    const { result } = renderHook(() => useToastsViewModel(props));

    const transactionCase = result.current.groups
      .flatMap(group => group.cases)
      .find(toastCase => toastCase.id === "broadcast");
    expect(transactionCase?.run).toBe(props.broadcast.onShow);
  });

  it("dismisses every toast", () => {
    const { result } = renderHook(() => useToastsViewModel(props));

    result.current.onDismissAll();

    expect(toast.dismissAll).toHaveBeenCalledTimes(1);
  });
});

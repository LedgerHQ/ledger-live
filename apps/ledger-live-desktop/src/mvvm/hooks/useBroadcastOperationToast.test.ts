import { toast } from "@ledgerhq/lumen-ui-react";
import { setDrawer } from "~/renderer/drawers/Provider";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { renderHookWithLiveAppProvider } from "tests/testSetup";
import { useBroadcastOperationToast } from "./useBroadcastOperationToast";

jest.mock("@ledgerhq/lumen-ui-react", () => ({
  ...jest.requireActual("@ledgerhq/lumen-ui-react"),
  toast: { success: jest.fn(() => ({ id: "toast-1" })), dismiss: jest.fn() },
}));

jest.mock("~/renderer/drawers/Provider", () => ({ setDrawer: jest.fn() }));

const operation = { operationId: "op", accountId: "account", parentId: "parent" };

describe("useBroadcastOperationToast", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows a persistent success toast with a details action", () => {
    const { result } = renderHookWithLiveAppProvider(() => useBroadcastOperationToast());

    result.current({ ...operation, onDetailsClick: jest.fn() });

    expect(toast.success).toHaveBeenCalledWith({
      title: "Transaction sent!",
      duration: 0,
      action: { label: "View details", onAction: expect.any(Function) },
    });
  });

  it("tracks the click, opens the operation drawer and dismisses the toast on action", () => {
    const onDetailsClick = jest.fn();
    const { result } = renderHookWithLiveAppProvider(() => useBroadcastOperationToast());
    result.current({ ...operation, onDetailsClick });

    jest.mocked(toast.success).mock.calls[0][0].action?.onAction();

    expect(onDetailsClick).toHaveBeenCalledTimes(1);
    expect(setDrawer).toHaveBeenCalledWith(OperationDetails, operation);
    expect(toast.dismiss).toHaveBeenCalledWith("toast-1");
  });
});

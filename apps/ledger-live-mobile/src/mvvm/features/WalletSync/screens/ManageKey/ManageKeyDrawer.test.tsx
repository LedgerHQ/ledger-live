import React from "react";
import { screen } from "@testing-library/react-native";
import { toKeyRingError } from "@features/platform-key-ring";
import { render } from "@tests/test-renderer";
import ManageKeyDrawer from "./ManageKeyDrawer";
import type { HookResult } from "./useManageKeyDrawer";

function v1Error(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function renderDrawer(error: Error) {
  const props = {
    isDrawerVisible: true,
    handleClose: jest.fn(),
    onClickConfirm: jest.fn(),
    handleCancel: jest.fn(),
    onCreateKey: jest.fn(),
    deleteMutation: { error, isPending: false },
  } as unknown as HookResult;
  return render(<ManageKeyDrawer {...props} />);
}

describe("ManageKeyDrawer", () => {
  it.each(["Not a member of trustchain", "You are not member"])(
    "shows the unauthorized member screen for the %s refusal as the client throws it",
    async message => {
      const thrown = toKeyRingError(v1Error("LedgerAPI4xx", message));

      renderDrawer(thrown as Error);

      expect(await screen.findByText(/This app is no longer synced/i)).toBeVisible();
    },
  );

  it("shows the same screen for the raw protocol error", async () => {
    renderDrawer(v1Error("LedgerAPI4xx", "Not a member of trustchain"));

    expect(await screen.findByText(/This app is no longer synced/i)).toBeVisible();
  });

  it("does not show the unauthorized member screen for another failure", () => {
    renderDrawer(toKeyRingError(v1Error("NetworkDown", "offline")) as Error);

    expect(screen.queryByText(/This app is no longer synced/i)).toBeNull();
  });
});

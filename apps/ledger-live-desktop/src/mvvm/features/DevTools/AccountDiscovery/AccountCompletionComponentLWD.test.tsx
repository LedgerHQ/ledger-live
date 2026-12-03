import React from "react";
import { render, screen } from "@testing-library/react";
import type { AccountCompletionJobState } from "@devtools/bindings";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { AccountCompletionComponentLWD } from "./AccountCompletionComponentLWD";

function BlockedReader() {
  const blocked = useDeviceBlocked();
  return <span>{blocked ? "blocked" : "unblocked"}</span>;
}

function renderCompletion(jobState: AccountCompletionJobState | undefined) {
  return render(
    <>
      <BlockedReader />
      <AccountCompletionComponentLWD
        jobState={jobState}
        extraProps={undefined}
        onClose={() => undefined}
      />
    </>,
  );
}

function scanning(stateType: string): AccountCompletionJobState {
  return {
    type: "scanning",
    stop: () => undefined,
    items: [{ state: { type: stateType } }],
  } as AccountCompletionJobState;
}

describe("AccountCompletionComponentLWD", () => {
  it("asks the user to wait and leaves the screen unlocked before an approval", () => {
    renderCompletion(undefined);

    expect(screen.getByText("Completing accounts…")).toBeVisible();
    expect(screen.getByText("unblocked")).toBeVisible();
    expect(screen.getByTestId("account-completion-pending")).toBeVisible();
  });

  it("blocks the screen while the device waits for approval", () => {
    renderCompletion(scanning("awaiting-approval"));

    expect(screen.getByText("Approve on your device…")).toBeVisible();
    expect(screen.getByText("blocked")).toBeVisible();
  });

  it("does not render the context a completed account carries", () => {
    const jobState = {
      type: "done",
      items: [{ state: { type: "completed", context: { viewKey: "view-key-secret" } } }],
    } as AccountCompletionJobState;

    renderCompletion(jobState);

    expect(screen.getByText("Completing accounts…")).toBeVisible();
    expect(screen.queryByText(/view-key-secret/)).toBeNull();
    expect(screen.getByText("unblocked")).toBeVisible();
  });
});

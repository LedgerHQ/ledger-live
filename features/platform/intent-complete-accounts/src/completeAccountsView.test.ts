import { completeAccountsView, type CompleteAccountsViewState } from "./completeAccountsView";

const APPROVE_TITLE = "Approve on your device…";
const COMPLETING_TITLE = "Completing accounts…";

function scanning(stateType: string, earlier?: string): CompleteAccountsViewState {
  const items = [{ state: { type: stateType } }];
  if (earlier !== undefined) items.unshift({ state: { type: earlier } });
  return { type: "scanning", items };
}

describe("completeAccountsView", () => {
  it("asks the user to wait before the device approval starts", () => {
    expect(completeAccountsView(undefined)).toEqual({
      title: COMPLETING_TITLE,
      lockWhileApproving: false,
      testID: "account-completion-pending",
    });
  });

  it.each(["waiting", "completed", "refused", "failed"])(
    "keeps the screen unlocked while the last account is %s",
    stateType => {
      expect(completeAccountsView(scanning(stateType))).toEqual({
        title: COMPLETING_TITLE,
        lockWhileApproving: false,
        testID: "account-completion-scanning",
      });
    },
  );

  it("locks the screen only while the last account is awaiting approval", () => {
    expect(completeAccountsView(scanning("awaiting-approval", "waiting"))).toEqual({
      title: APPROVE_TITLE,
      lockWhileApproving: true,
      testID: "account-completion-scanning",
    });
  });

  it("unlocks once a later account is no longer awaiting approval", () => {
    expect(completeAccountsView(scanning("waiting", "awaiting-approval")).lockWhileApproving).toBe(
      false,
    );
  });

  it.each(["done", "error"] as const)("names the %s job state and stays unlocked", type => {
    expect(completeAccountsView({ type, items: [{ state: { type: "completed" } }] })).toEqual({
      title: COMPLETING_TITLE,
      lockWhileApproving: false,
      testID: `account-completion-${type}`,
    });
  });

  it("does not read the context a completed account carries", () => {
    const jobState = {
      type: "done",
      items: [{ state: { type: "completed", context: { viewKey: "view-key-secret" } } }],
    };

    expect(JSON.stringify(completeAccountsView(jobState))).not.toContain("view-key-secret");
  });
});

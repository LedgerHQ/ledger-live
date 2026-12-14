import type { EarnPosition } from "@domain/entity-earn-position";
import type { StakePositionStep } from "../state/stakePositionStepReducer";
import type { ReadyStakePositionData, StakePositionData, StakePositionSnapshot } from "../types";
import {
  stakePositionContentOf,
  stakePositionHeadingOf,
  stakePositionPageKeyOf,
  stakePositionRevisionOf,
  stakePositionTrackedStepOf,
  type StakePositionContentInputs,
  type StakePositionExit,
} from "./stakePositionContent";

type Exit = StakePositionExit & Readonly<{ validatorName: string }>;

const SNAPSHOT: StakePositionSnapshot = {
  state: "active",
  amount: 5n,
  withdrawableAmount: 0n,
  canStake: true,
  canWithdraw: false,
};

const READY: ReadyStakePositionData = {
  kind: "ready",
  position: { validatorName: "Validator", validatorAddress: "", id: "stake" } as EarnPosition,
  status: "active",
  isStale: false,
  isPolling: false,
};

const SIGNED_EXIT: Exit = { transactionKey: "signed", validatorName: "Signed" };

function inputs(
  overrides: Partial<StakePositionContentInputs<Exit>> = {},
): StakePositionContentInputs<Exit> {
  return {
    data: READY,
    snapshot: SNAPSHOT,
    isSyncing: false,
    isClosed: false,
    whenUnavailable: "notFound",
    detailsExtra: {},
    confirmableExit: validatorName => ({ transactionKey: "confirm", validatorName }),
    exitToSign: SIGNED_EXIT,
    ...overrides,
  };
}

const DETAILS: StakePositionStep = { name: "details" };
const CONFIRM: StakePositionStep = { name: "confirm", action: "deactivate" };

describe("stakePositionContentOf", () => {
  describe("details", () => {
    it("should show the details when the backend and the chain both hold the position", () => {
      expect(stakePositionContentOf(DETAILS, inputs())).toEqual({
        view: "details",
        data: READY,
        snapshot: SNAPSHOT,
      });
    });

    it("should add what the app adds to the details", () => {
      const content = stakePositionContentOf(
        DETAILS,
        inputs({ detailsExtra: { isExitInFlight: true } }),
      );

      expect(content).toEqual(expect.objectContaining({ view: "details", isExitInFlight: true }));
    });

    it.each<[string, StakePositionData]>([
      ["loading", { kind: "loading" }],
      ["unavailable and the app waits", { kind: "unavailable" }],
    ])("should be loading when the backend is %s", (_, data) => {
      const whenUnavailable = data.kind === "unavailable" ? "loading" : "notFound";

      expect(stakePositionContentOf(DETAILS, inputs({ data, whenUnavailable }))).toEqual({
        view: "loading",
      });
    });

    it("should be not found when the backend is unavailable and the app does not wait", () => {
      expect(
        stakePositionContentOf(
          DETAILS,
          inputs({ data: { kind: "unavailable" }, whenUnavailable: "notFound" }),
        ),
      ).toEqual({ view: "notFound" });
    });

    it("should be not found when the backend has no row", () => {
      expect(stakePositionContentOf(DETAILS, inputs({ data: { kind: "notFound" } }))).toEqual({
        view: "notFound",
      });
    });

    it("should carry the retry of a failed read", () => {
      const retry = jest.fn();

      expect(stakePositionContentOf(DETAILS, inputs({ data: { kind: "error", retry } }))).toEqual({
        view: "error",
        retry,
      });
    });

    it("should be loading while the account syncs and the chain does not hold the position yet", () => {
      expect(
        stakePositionContentOf(DETAILS, inputs({ snapshot: undefined, isSyncing: true })),
      ).toEqual({ view: "loading" });
    });

    it("should be not found when the synced account does not hold the position", () => {
      expect(
        stakePositionContentOf(DETAILS, inputs({ snapshot: undefined, isSyncing: false })),
      ).toEqual({ view: "notFound" });
    });
  });

  describe("confirm", () => {
    it("should build the exit with the validator name of the backend position", () => {
      const confirmableExit = jest.fn((validatorName: string) => ({
        transactionKey: "confirm",
        validatorName,
      }));

      const content = stakePositionContentOf(CONFIRM, inputs({ confirmableExit }));

      expect(confirmableExit).toHaveBeenCalledWith("Validator");
      expect(content).toEqual({
        view: "transaction",
        exit: { transactionKey: "confirm", validatorName: "Validator" },
        action: "deactivate",
        stage: "confirm",
      });
    });

    it("should stay on the details when the account holds no position to exit", () => {
      expect(stakePositionContentOf(CONFIRM, inputs({ confirmableExit: null })).view).toBe(
        "details",
      );
    });

    it("should stay on the details while the backend is awaited for a transaction that may have landed", () => {
      const content = stakePositionContentOf(
        CONFIRM,
        inputs({ data: { ...READY, isPolling: true } }),
      );

      expect(content.view).toBe("details");
    });

    it("should follow the details when they are not available", () => {
      expect(stakePositionContentOf(CONFIRM, inputs({ data: { kind: "loading" } }))).toEqual({
        view: "loading",
      });
    });
  });

  describe("signing and broadcasting", () => {
    it.each(["signing", "broadcasting"] as const)(
      "should show the exit the user confirmed while %s",
      stage => {
        const step: StakePositionStep = { name: stage, action: "withdraw" };

        expect(stakePositionContentOf(step, inputs())).toEqual({
          view: "transaction",
          exit: SIGNED_EXIT,
          action: "withdraw",
          stage,
        });
      },
    );

    it.each(["signing", "broadcasting"] as const)(
      "should be loading while %s without an exit to sign",
      stage => {
        const step: StakePositionStep = { name: stage, action: "withdraw" };

        expect(stakePositionContentOf(step, inputs({ exitToSign: null }))).toEqual({
          view: "loading",
        });
      },
    );

    it("should not start a signature from a surface that is closing", () => {
      const step: StakePositionStep = { name: "signing", action: "withdraw" };

      expect(stakePositionContentOf(step, inputs({ isClosed: true }))).toEqual({
        view: "loading",
      });
    });

    it("should keep the broadcast of a surface that is closing", () => {
      const step: StakePositionStep = { name: "broadcasting", action: "withdraw" };

      expect(stakePositionContentOf(step, inputs({ isClosed: true })).view).toBe("transaction");
    });
  });

  describe("results", () => {
    it("should show the success of the action", () => {
      expect(stakePositionContentOf({ name: "success", action: "withdraw" }, inputs())).toEqual({
        view: "success",
        action: "withdraw",
      });
    });

    it("should show the failure with its error and whether it was signed", () => {
      const error = new Error("refused");
      const step: StakePositionStep = {
        name: "failure",
        action: "deactivate",
        error,
        signed: true,
      };

      expect(stakePositionContentOf(step, inputs())).toEqual({
        view: "failure",
        action: "deactivate",
        error,
        isSigned: true,
      });
    });
  });
});

describe("stakePositionRevisionOf", () => {
  const account = { balance: { toString: () => "10" }, spendableBalance: { toString: () => "7" } };

  it("should be empty without a chain position", () => {
    expect(stakePositionRevisionOf(account, undefined)).toBe("");
  });

  it("should join the position and the balances", () => {
    expect(stakePositionRevisionOf(account, SNAPSHOT)).toBe("active:5:0:true:false:10:7");
  });

  it.each([
    ["the position", { ...SNAPSHOT, amount: 6n }, account],
    [
      "the balance",
      SNAPSHOT,
      { balance: { toString: () => "11" }, spendableBalance: account.spendableBalance },
    ],
    [
      "the spendable balance",
      SNAPSHOT,
      { balance: account.balance, spendableBalance: { toString: () => "8" } },
    ],
  ])("should change when %s changes", (_, snapshot, changed) => {
    expect(stakePositionRevisionOf(changed, snapshot)).not.toBe(
      stakePositionRevisionOf(account, SNAPSHOT),
    );
  });
});

describe("stakePositionTrackedStepOf", () => {
  const exit: Exit = { transactionKey: "k", validatorName: "v" };

  it.each([
    [{ view: "notFound" }, { page: "unavailable", reason: "not_found" }],
    [
      { view: "error", retry: jest.fn() },
      { page: "unavailable", reason: "load_error" },
    ],
    [{ view: "loading" }, null],
    [
      { view: "success", action: "withdraw" },
      { page: "success", action: "withdraw" },
    ],
    [
      { view: "failure", action: "deactivate", error: new Error("x"), isSigned: false },
      { page: "failure", action: "deactivate" },
    ],
    [
      { view: "transaction", exit, action: "deactivate", stage: "confirm" },
      { page: "confirm", action: "deactivate" },
    ],
    [{ view: "transaction", exit, action: "deactivate", stage: "signing" }, null],
    [{ view: "transaction", exit, action: "deactivate", stage: "broadcasting" }, null],
  ] as const)("should track %j as %j", (content, expected) => {
    expect(stakePositionTrackedStepOf(content)).toEqual(expected);
  });

  it("should track the details with the status of the position", () => {
    const content = stakePositionContentOf(DETAILS, inputs());

    expect(stakePositionTrackedStepOf(content)).toEqual({
      page: "details",
      positionStatus: "active",
    });
  });
});

describe("stakePositionPageKeyOf", () => {
  it("should be empty without a tracked step", () => {
    expect(stakePositionPageKeyOf(null)).toBeNull();
  });

  it("should key a page with an action by both", () => {
    expect(stakePositionPageKeyOf({ page: "confirm", action: "withdraw" })).toBe(
      "confirm:withdraw",
    );
  });

  it("should key a page without an action by the page", () => {
    expect(stakePositionPageKeyOf({ page: "details", positionStatus: "active" })).toBe("details");
  });
});

describe("stakePositionHeadingOf", () => {
  const exit: Exit = { transactionKey: "k", validatorName: "v" };

  it("should name the action on the confirmation, whatever its stage", () => {
    expect(
      stakePositionHeadingOf({ view: "transaction", exit, action: "withdraw", stage: "signing" }),
    ).toEqual({ kind: "confirm", action: "withdraw" });
  });

  it.each(["success", "failure"] as const)("should show a result heading for a %s", view => {
    const content =
      view === "success"
        ? ({ view, action: "withdraw" } as const)
        : ({ view, action: "withdraw", error: new Error("x"), isSigned: false } as const);

    expect(stakePositionHeadingOf(content)).toEqual({ kind: "result", outcome: view });
  });

  it.each([{ view: "loading" }, { view: "notFound" }] as const)(
    "should show the details heading for %j",
    content => {
      expect(stakePositionHeadingOf(content)).toEqual({ kind: "details" });
    },
  );
});

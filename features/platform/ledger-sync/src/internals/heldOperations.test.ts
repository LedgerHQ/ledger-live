/**
 * @jest-environment jsdom
 */
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { renderLedgerSyncHook } from "../__tests__/harness";
import {
  heldLedgerSyncOperation,
  heldLedgerSyncOperationCount,
  holdLedgerSyncOperation,
  releaseLedgerSyncOperation,
  withHeldLedgerSyncOperation,
} from "./heldOperations";
import { startLedgerSyncOperation } from "./operation";

function operationOfAStore() {
  const { store } = renderLedgerSyncHook(() => fakeKeyRingClient({}));
  return startLedgerSyncOperation(store.getState());
}

describe("heldOperations", () => {
  it("should hand the operation back for its ticket, until it is released", () => {
    const operation = operationOfAStore();
    const ticket = holdLedgerSyncOperation(operation);

    expect(heldLedgerSyncOperation(ticket)).toBe(operation);
    releaseLedgerSyncOperation(ticket);

    expect(heldLedgerSyncOperation(ticket)).toBeUndefined();
  });

  it("should give each hold its own ticket", () => {
    const operation = operationOfAStore();
    const first = holdLedgerSyncOperation(operation);
    const second = holdLedgerSyncOperation(operation);

    expect(second).not.toBe(first);
    releaseLedgerSyncOperation(first);
    expect(heldLedgerSyncOperation(second)).toBe(operation);
    releaseLedgerSyncOperation(second);
  });

  it("should hold the operation while the run does, then release it", async () => {
    const operation = operationOfAStore();
    let during: unknown;

    const result = await withHeldLedgerSyncOperation(operation, async ticket => {
      during = heldLedgerSyncOperation(ticket);
      return "done";
    });

    expect(result).toBe("done");
    expect(during).toBe(operation);
    expect(heldLedgerSyncOperationCount()).toBe(0);
  });

  it("should release the operation when the run fails", async () => {
    const operation = operationOfAStore();

    await expect(
      withHeldLedgerSyncOperation(operation, () => Promise.reject(new Error("failed"))),
    ).rejects.toThrow("failed");

    expect(heldLedgerSyncOperationCount()).toBe(0);
  });
});

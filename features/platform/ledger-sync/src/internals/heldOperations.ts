import { z } from "zod";
import type { LedgerSyncOperation } from "./operation";

const LedgerSyncOperationTicketSchema = z.number().int().brand<"LedgerSyncOperationTicket">();

/**
 * The plain number a request argument carries in place of an operation: the operation reaches the
 * member key through its session, so it never is part of an argument, an action or the state.
 */
export type LedgerSyncOperationTicket = z.infer<typeof LedgerSyncOperationTicketSchema>;

const heldOperations = new Map<LedgerSyncOperationTicket, LedgerSyncOperation>();
let lastTicket = 0;

/** Holds `operation` until `releaseLedgerSyncOperation`, and returns its ticket. */
export function holdLedgerSyncOperation(operation: LedgerSyncOperation): LedgerSyncOperationTicket {
  lastTicket += 1;
  const ticket = LedgerSyncOperationTicketSchema.parse(lastTicket);
  heldOperations.set(ticket, operation);
  return ticket;
}

/** Lets go of the operation of `ticket`. */
export function releaseLedgerSyncOperation(ticket: LedgerSyncOperationTicket): void {
  heldOperations.delete(ticket);
}

/**
 * Holds `operation` while `run` does, and hands `run` the ticket of it. The ticket is released when
 * `run` settles, whether or not the request ever read it (an aborted one does not).
 */
export async function withHeldLedgerSyncOperation<Result>(
  operation: LedgerSyncOperation,
  run: (ticket: LedgerSyncOperationTicket) => PromiseLike<Result>,
): Promise<Result> {
  const ticket = holdLedgerSyncOperation(operation);
  try {
    return await run(ticket);
  } finally {
    releaseLedgerSyncOperation(ticket);
  }
}

/** The operation held for `ticket`, or undefined once its request settled. */
export function heldLedgerSyncOperation(
  ticket: LedgerSyncOperationTicket,
): LedgerSyncOperation | undefined {
  return heldOperations.get(ticket);
}

/** What the tests read: no operation stays held once its request settled. */
export function heldLedgerSyncOperationCount(): number {
  return heldOperations.size;
}

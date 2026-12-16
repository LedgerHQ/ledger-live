/* eslint-disable @typescript-eslint/consistent-type-assertions */
import { createApi as createAlgorandApi } from "@ledgerhq/coin-algorand/api";
import { createLocalAlgorandApi } from "./coinModuleApi";

jest.mock("@ledgerhq/coin-algorand/api", () => ({ createApi: jest.fn() }));

const mockCreateAlgorandApi = createAlgorandApi as jest.Mock;

const makeOperation = (details: Record<string, unknown>) => {
  return {
    details,
    id: "TX",
    type: "OUT",
    value: 1000n,
    asset: { type: "native" },
    senders: ["SENDER"],
    recipients: ["RECIPIENT"],
    tx: {
      hash: "TX",
      fees: 1000n,
      date: new Date(0),
      block: { height: 1 },
      failed: false,
    },
  };
};

describe("algorand coinModuleApi note adapter", () => {
  const listOperations = jest.fn();
  const craftTransaction = jest.fn();
  const context = {} as any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateAlgorandApi.mockReturnValue({ listOperations, craftTransaction });
  });

  it("turns the note StringMemo of each listed operation into its base64 value", async () => {
    listOperations.mockResolvedValue({
      items: [
        makeOperation({
          memo: { type: "string", kind: "note", value: "aGk=" },
          ledgerOpType: "OPT_IN",
        }),
      ],
      next: "CURSOR",
    });

    const api = createLocalAlgorandApi("algorand");
    const page = await api.listOperations(context, "ADDRESS", { minHeight: 0, order: "desc" });

    expect(listOperations).toHaveBeenCalledWith(context, "ADDRESS", {
      minHeight: 0,
      order: "desc",
    });
    expect(page.next).toBe("CURSOR");
    expect(page.items[0].details).toEqual({ memo: "aGk=", ledgerOpType: "OPT_IN" });
  });

  it("leaves an operation without a note untouched", async () => {
    const withoutNote = makeOperation({ ledgerOpType: "OPT_OUT" });
    listOperations.mockResolvedValue({ items: [withoutNote], next: undefined });

    const api = createLocalAlgorandApi("algorand");
    const page = await api.listOperations(context, "ADDRESS", { minHeight: 0, order: "desc" });

    expect(page.items[0]).toBe(withoutNote);
  });

  it("passes every other method of coin-algorand's api through", () => {
    expect(createLocalAlgorandApi("algorand").craftTransaction).toBe(craftTransaction);
  });
});

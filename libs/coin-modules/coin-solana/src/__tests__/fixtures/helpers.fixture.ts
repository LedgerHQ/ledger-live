import BigNumber from "bignumber.js";
import { Transaction } from "../../types";

export function transaction(options?: {
  kind?: Transaction["model"]["kind"];
  subAccountId?: string;
  raw?: string;
  uiState?: Record<string, unknown>;
  templateId?: string;
}): Transaction {
  const kind = options?.kind ?? "transfer";
  const defaultUiState = { subAccountId: options?.subAccountId, memo: "random memo for unit test" };
  const uiState = options?.uiState ? { ...defaultUiState, ...options.uiState } : defaultUiState;
  return {
    family: "solana",
    amount: new BigNumber(0),
    recipient: "",
    model: {
      kind,
      uiState,
      commandDescriptor: {
        command: {
          kind,
          sender: "Hj69wRzkrFuf1Nby4yzPEFHdsmQdMoVYjvDKZSLjZFEp",
          recipient: "DwRL6XkPAtM1bfuySJKZGn2t9WeG25RC39isAu2nwak4",
          amount: 0,
        },
        fee: 0,
        warnings: {},
        errors: {},
      },
    },
    raw: options?.raw ?? "",
    templateId: options?.templateId ?? "",
  } as unknown as Transaction;
}

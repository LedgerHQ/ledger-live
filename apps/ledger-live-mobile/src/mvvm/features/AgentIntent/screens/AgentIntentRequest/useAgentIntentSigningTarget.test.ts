import type { Account } from "@ledgerhq/types-live";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import type { AccountReceive } from "@domain/entity-account-receive";
import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import type { AgentIntentSendOperation } from "@domain/entity-agent-intent";
import {
  mockEvmSendOperation,
  mockSolanaSendOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { renderHook } from "@tests/test-renderer";
import { useAgentIntentSigningTarget } from "./useAgentIntentSigningTarget";

jest.mock("@features/platform-account-data", () => ({
  useAccountDataBatch: jest.fn(),
}));

const ethEntry = LegacyAccountEntrySchema.parse(
  mockAccountEntry({ descriptor: mockAddressAccountDescriptor() }),
);
const ethAccount: Account = {
  ...genAccount("ethereum", { currency: getCryptoCurrencyById("ethereum") }),
  id: ethEntry.legacyId,
};

function renderTarget(
  operation: AgentIntentSendOperation | undefined,
  receive: AccountReceive = mockAccountReceive(),
) {
  return renderHook(() => useAgentIntentSigningTarget(operation), {
    overrideInitialState: state => ({
      ...state,
      accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([ethEntry])),
      accountReceives: { [ethEntry.accountUUID]: { revision: 0, receive } },
      accounts: { ...state.accounts, active: [ethAccount] },
    }),
  });
}

describe("useAgentIntentSigningTarget", () => {
  it("should sign with the account receiving on the sender address, whatever its case", () => {
    const sender = mockEvmSendOperation().sender.toLowerCase();

    const { result } = renderTarget(mockEvmSendOperation({ sender }));

    expect(result.current?.account).toBe(ethAccount);
    expect(result.current?.derivationPath).toBe("44'/60'/0'/0/0");
    expect(result.current?.signer.family).toBe("evm");
  });

  it("should find no account when none receives on the sender address", () => {
    const { result } = renderTarget(
      mockEvmSendOperation({ sender: "0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF" }),
    );

    expect(result.current).toBeUndefined();
  });

  it("should find no account on another network", () => {
    const { result } = renderTarget(mockSolanaSendOperation());

    expect(result.current).toBeUndefined();
  });

  it("should find no account when the device cannot verify the address", () => {
    const { result } = renderTarget(
      mockEvmSendOperation(),
      mockAccountReceive({ verification: undefined }),
    );

    expect(result.current).toBeUndefined();
  });

  it("should find no account without an intent", () => {
    const { result } = renderTarget(undefined);

    expect(result.current).toBeUndefined();
  });
});

import type { Account, TokenAccount } from "@ledgerhq/types-live";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { importLLDCoinFamily } from "~/renderer/families";
import type { State } from "~/renderer/reducers";
import { openReceiveAddressDialog } from "@features/flow-receive/state";
import { openAssetAndAccountDialog } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import {
  openModalWithReceiveFlow,
  openReceiveFromLegacyModal,
} from "~/renderer/modals/Receive/openReceiveFromLegacyModal";
import { openReceiveFlow } from "../openReceiveFlow";

jest.mock("~/renderer/families", () => ({ importLLDCoinFamily: jest.fn() }));
jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetAndAccount", () => ({
  openAssetAndAccountDialog: jest.fn(),
}));

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const ethereum = getCryptoCurrencyById("ethereum");
const ethAccount: Account = { ...genAccount("eth", { currency: ethereum }), id: entry.legacyId };
const usdcAccount = {
  type: "TokenAccount",
  id: `${entry.legacyId}+ethereum%2Ferc20%2Fusd__coin`,
  parentId: entry.legacyId,
  token: { type: "TokenCurrency", id: "ethereum/erc20/usd__coin", parentCurrencyId: ethereum.id },
} as unknown as TokenAccount;
const unknownAccount: Account = genAccount("unknown", { currency: ethereum });

type Flags = Partial<{
  newReceiveFlow: { enabled: boolean; params: { excludedCurrencyIds: string[] } };
  noah: { enabled: boolean; params: { activeCurrencyIds: string[] } };
}>;

function makeState({
  flags = { newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } } },
  onboardingReceive = false,
}: { flags?: Flags; onboardingReceive?: boolean } = {}) {
  return {
    featureFlags: { resolved: flags },
    accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
    accounts: [ethAccount],
    onboarding: { isOnboardingReceiveFlow: onboardingReceive },
  } as unknown as State;
}

async function run(thunk: ReturnType<typeof openReceiveFlow>, state = makeState()) {
  const dispatch = jest.fn();
  await thunk(dispatch, () => state, undefined);
  return dispatch;
}

const legacyModal = (data: object) =>
  expect.objectContaining({
    payload: { name: "MODAL_RECEIVE", data: expect.objectContaining(data) },
  });

describe("openReceiveFlow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(importLLDCoinFamily).mockResolvedValue({} as never);
  });

  it("opens the address dialog for an account the account model holds", async () => {
    const dispatch = await run(
      openReceiveFromLegacyModal({ account: ethAccount, sourcePage: "Account Page" }),
    );

    expect(dispatch).toHaveBeenCalledWith(
      openReceiveAddressDialog({
        accountUUID: entry.accountUUID,
        assetId: "ethereum" as never,
        source: "Account Page",
      }),
    );
  });

  it("opens a selected token with just the model account UUID and asset ID", async () => {
    const target = { accountUUID: entry.accountUUID, assetId: usdcAccount.token.id };
    const dispatch = await run(openReceiveFlow({ target }), { ...makeState(), accounts: [] });
    expect(dispatch).toHaveBeenCalledWith(
      openReceiveAddressDialog({ ...target, source: undefined }),
    );
  });

  it("opens a token using the account page's account ID with an empty legacy store", async () => {
    const dispatch = await run(
      openReceiveFlow({ target: { accountId: ethAccount.id, assetId: usdcAccount.token.id } }),
      { ...makeState(), accounts: [] },
    );
    expect(dispatch).toHaveBeenCalledWith(
      openReceiveAddressDialog({
        accountUUID: entry.accountUUID,
        assetId: usdcAccount.token.id,
        source: undefined,
      }),
    );
  });

  it("preselects the saved token in the old modal for a model target when the flag is off", async () => {
    const state = makeState({ flags: {} });
    const main = { ...ethAccount, subAccounts: [usdcAccount] };
    const dispatch = await run(
      openReceiveFlow({
        target: { accountUUID: entry.accountUUID, assetId: usdcAccount.token.id },
      }),
      { ...state, accounts: [main] },
    );
    expect(dispatch).toHaveBeenCalledWith(
      legacyModal({ account: usdcAccount, parentAccount: main }),
    );
  });

  it("preselects the account in the old modal when the account page has no model entry yet", async () => {
    const state = { ...makeState(), accounts: [unknownAccount] };
    const dispatch = await run(
      openReceiveFlow({ target: { accountId: unknownAccount.id, assetId: ethereum.id } }),
      state,
    );
    expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: unknownAccount }));
  });

  it("opens the address dialog on the token of a token account", async () => {
    const dispatch = await run(
      openReceiveFromLegacyModal({ account: usdcAccount, parentAccount: ethAccount }),
    );

    expect(dispatch).toHaveBeenCalledWith(
      openReceiveAddressDialog(
        expect.objectContaining({ accountUUID: entry.accountUUID, assetId: usdcAccount.token.id }),
      ),
    );
  });

  it("finds the parent of a token account given without it", async () => {
    const dispatch = await run(openReceiveFromLegacyModal({ account: usdcAccount }));

    expect(dispatch).toHaveBeenCalledWith(
      openReceiveAddressDialog(expect.objectContaining({ accountUUID: entry.accountUUID })),
    );
  });

  describe("keeps the legacy modal", () => {
    it("when the flag is off", async () => {
      const state = makeState({
        flags: { newReceiveFlow: { enabled: false, params: { excludedCurrencyIds: [] } } },
      });
      const dispatch = await run(
        openReceiveFromLegacyModal({ account: ethAccount, sourcePage: "x" }),
        state,
      );

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount, sourcePage: "x" }));
      expect(importLLDCoinFamily).not.toHaveBeenCalled();
    });

    it("when the account model does not hold the account", async () => {
      const dispatch = await run(openReceiveFromLegacyModal({ account: unknownAccount }));

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: unknownAccount }));
    });

    it("when the currency is excluded by the flag", async () => {
      const state = makeState({
        flags: { newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: ["ethereum"] } } },
      });
      const dispatch = await run(openReceiveFromLegacyModal({ account: ethAccount }), state);

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
    });

    it("when the family config does not support the account", async () => {
      jest.mocked(importLLDCoinFamily).mockResolvedValue({
        receiveAddressConfig: () => ({ isSupported: false }),
      } as never);
      const dispatch = await run(openReceiveFromLegacyModal({ account: ethAccount }));

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
    });

    it("during the onboarding receive", async () => {
      const dispatch = await run(
        openReceiveFromLegacyModal({ account: ethAccount }),
        makeState({ onboardingReceive: true }),
      );

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
    });

    it("for an asset with the Noah bank transfer option", async () => {
      const state = makeState({
        flags: {
          newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
          noah: { enabled: true, params: { activeCurrencyIds: ["ethereum"] } },
        },
      });
      const dispatch = await run(openReceiveFromLegacyModal({ account: ethAccount }), state);

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
    });
  });

  it("falls back to the legacy modal when routing fails", async () => {
    jest.mocked(importLLDCoinFamily).mockRejectedValue(new Error("chunk load failed"));
    const dispatch = await run(openReceiveFromLegacyModal({ account: ethAccount }));

    expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
  });

  describe("after the Noah crypto choice (shouldUseReceiveOptions: false)", () => {
    const noahState = () =>
      makeState({
        flags: {
          newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
          noah: { enabled: true, params: { activeCurrencyIds: ["ethereum"] } },
        },
      });

    it("opens the address dialog for a Noah asset account", async () => {
      const dispatch = await run(
        openReceiveFromLegacyModal({ account: ethAccount, shouldUseReceiveOptions: false }),
        noahState(),
      );

      expect(dispatch).toHaveBeenCalledWith(
        openReceiveAddressDialog(expect.objectContaining({ accountUUID: entry.accountUUID })),
      );
    });

    it("opens the asset dialog of a Noah asset page", async () => {
      await run(
        openReceiveFromLegacyModal({
          currencyIds: ["ethereum"],
          legacyAccount: { account: ethAccount },
          shouldUseReceiveOptions: false,
        }),
        noahState(),
      );

      expect(openAssetAndAccountDialog).toHaveBeenCalledWith(
        expect.objectContaining({ currencies: ["ethereum"] }),
        expect.any(Function),
      );
    });

    it("keeps the options off when it falls back to the legacy modal", async () => {
      const dispatch = await run(
        openReceiveFromLegacyModal({ account: unknownAccount, shouldUseReceiveOptions: false }),
        noahState(),
      );

      expect(dispatch).toHaveBeenCalledWith(
        legacyModal({ account: unknownAccount, shouldUseReceiveOptions: false }),
      );
    });
  });

  describe("without an account", () => {
    it("opens the asset dialog, then routes the selected account", async () => {
      const dispatch = await run(openReceiveFlow({ sourcePage: "Portfolio" }));

      const [params] = jest.mocked(openAssetAndAccountDialog).mock.calls[0];
      expect(params).toMatchObject({ currencies: [], flow: "receive_flow", source: "Portfolio" });

      params.onSuccess?.(ethAccount);
      await new Promise(resolve => setImmediate(resolve));
      expect(dispatch).toHaveBeenCalledWith(
        openReceiveAddressDialog(expect.objectContaining({ accountUUID: entry.accountUUID })),
      );
    });

    it("lets the user pick on an asset page, the legacy modal keeping its account", async () => {
      const dispatch = await run(
        openReceiveFlow({
          currencyIds: ["ethereum"],
          fallbackTarget: { accountId: ethAccount.id, assetId: ethereum.id },
        }),
      );

      expect(openAssetAndAccountDialog).toHaveBeenCalledWith(
        expect.objectContaining({ currencies: ["ethereum"], areCurrenciesFiltered: true }),
        expect.any(Function),
      );
      expect(dispatch).not.toHaveBeenCalledWith(legacyModal({}));
    });

    it("preselects the asset page account in the legacy modal when the flag is off", async () => {
      const state = makeState({
        flags: { newReceiveFlow: { enabled: false, params: { excludedCurrencyIds: [] } } },
      });
      const dispatch = await run(
        openReceiveFlow({
          currencyIds: ["ethereum"],
          fallbackTarget: { accountId: ethAccount.id, assetId: ethereum.id },
        }),
        state,
      );

      expect(dispatch).toHaveBeenCalledWith(legacyModal({ account: ethAccount }));
      expect(dispatch.mock.calls[0][0].payload.data).not.toHaveProperty("currencyIds");
    });

    it("opens the legacy modal on the account picked in token mode, out of token mode", async () => {
      const dispatch = await run(
        openReceiveFromLegacyModal({
          account: ethAccount,
          parentAccount: null,
          receiveTokenMode: true,
        }),
      );
      const [params] = jest.mocked(openAssetAndAccountDialog).mock.calls[0];

      params.onSuccess?.(unknownAccount);
      await new Promise(resolve => setImmediate(resolve));
      expect(dispatch).toHaveBeenCalledWith(
        legacyModal({ account: unknownAccount, parentAccount: undefined, receiveTokenMode: false }),
      );
    });

    it("limits the asset dialog to the network of a token mode account", async () => {
      await run(openReceiveFromLegacyModal({ account: ethAccount, receiveTokenMode: true }));

      expect(openAssetAndAccountDialog).toHaveBeenCalledWith(
        expect.objectContaining({ networkIds: ["ethereum"] }),
        expect.any(Function),
      );
    });

    it("limits the asset dialog to the assets of an asset page without a Noah asset", async () => {
      const state = makeState({
        flags: {
          newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
          noah: { enabled: true, params: { activeCurrencyIds: ["ethereum/erc20/usd__coin"] } },
        },
      });
      await run(openReceiveFromLegacyModal({ currencyIds: ["bitcoin"] }), state);

      expect(openAssetAndAccountDialog).toHaveBeenCalledWith(
        expect.objectContaining({ currencies: ["bitcoin"], areCurrenciesFiltered: true }),
        expect.any(Function),
      );
    });

    it("shows the options of an asset page with a Noah asset, whatever account it preselects", async () => {
      const state = makeState({
        flags: {
          newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
          noah: { enabled: true, params: { activeCurrencyIds: ["ethereum/erc20/usd__coin"] } },
        },
      });
      const currencyIds = ["ethereum", "ethereum/erc20/usd__coin"];
      const dispatch = await run(
        openReceiveFromLegacyModal({ currencyIds, legacyAccount: { account: ethAccount } }),
        state,
      );

      expect(openAssetAndAccountDialog).not.toHaveBeenCalled();
      expect(dispatch).toHaveBeenCalledWith(legacyModal({ currencyIds, account: ethAccount }));
    });

    it("keeps the legacy modal and its options on an asset page with a Noah asset", async () => {
      const state = makeState({
        flags: {
          newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
          noah: { enabled: true, params: { activeCurrencyIds: ["ethereum/erc20/usd__coin"] } },
        },
      });
      const dispatch = await run(
        openReceiveFromLegacyModal({ currencyIds: ["ethereum/erc20/usd__coin"] }),
        state,
      );

      expect(openAssetAndAccountDialog).not.toHaveBeenCalled();
      expect(dispatch).toHaveBeenCalledWith(legacyModal({}));
    });
  });
});

describe("openModalWithReceiveFlow", () => {
  it("opens any other modal as is", () => {
    const dispatch = jest.fn();
    openModalWithReceiveFlow("MODAL_SETTINGS_ACCOUNT", { account: ethAccount } as never)(
      dispatch,
      () => makeState(),
      undefined,
    );

    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ name: "MODAL_SETTINGS_ACCOUNT" }),
      }),
    );
  });

  it("routes MODAL_RECEIVE through openReceiveFlow", () => {
    const dispatch = jest.fn();
    openModalWithReceiveFlow("MODAL_RECEIVE", { account: ethAccount })(
      dispatch,
      () => makeState(),
      undefined,
    );

    expect(dispatch).toHaveBeenCalledWith(expect.any(Function));
  });
});

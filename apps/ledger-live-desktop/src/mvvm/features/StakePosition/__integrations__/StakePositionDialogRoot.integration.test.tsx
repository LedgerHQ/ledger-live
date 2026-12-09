import React from "react";
import { useNavigate } from "react-router";
import BigNumber from "bignumber.js";
import { act, render, renderHook, screen } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import {
  abandonStakePosition,
  commitStakePosition,
  useStakePositionRequester,
  type StakePositionOpenResult,
} from "@features/flow-stake-position";
import { removeAccount } from "~/renderer/actions/accounts";
import { selectIsDialogOpen } from "~/renderer/reducers/dialogs";
import StakePositionDialogRoot from "../StakePositionDialogRoot";
import { useStakePositionDialogRootViewModel } from "../StakePositionDialogRoot/useStakePositionDialogRootViewModel";
import type { StakePositionDialogContentProps } from "../types";

const mockNavigateToStakeForAccount = jest.fn();
jest.mock("LLD/hooks/useNavigateToStakeForAccount", () => ({
  useNavigateToStakeForAccount: () => ({
    navigateToStakeForAccount: mockNavigateToStakeForAccount,
  }),
}));

function MockContent({ request, phase }: StakePositionDialogContentProps<Account>) {
  return (
    <div data-testid="family-content">
      {request.positionId} {phase}
    </div>
  );
}

let mockHasContent = true;
jest.mock("~/renderer/families", () => ({
  useLLDCoinFamily: () => ({
    StakePositionDialogContent: mockHasContent ? MockContent : undefined,
  }),
}));

const solana = getCryptoCurrencyById("solana");
const POSITION_ID = "stake-account-address";
const flushPromises = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

const solanaAccount = (seed: string): Account => ({
  ...genAccount(`stake-position-root-${seed}`, { currency: solana, operationsSize: 0 }),
  balance: new BigNumber(1),
  spendableBalance: new BigNumber(1),
});

function setup(accounts: Account[]) {
  const hook = renderHook(
    () => ({
      viewModel: useStakePositionDialogRootViewModel(),
      request: useStakePositionRequester("earn"),
      navigate: useNavigate(),
    }),
    { initialState: { accounts } },
  );
  const answers: StakePositionOpenResult[] = [];
  const open = (accountId: string) => {
    act(() => {
      hook.result.current.request({ accountId, positionId: POSITION_ID }).then(answer => {
        answers.push(answer);
      });
    });
  };
  return { ...hook, open, answers };
}

describe("StakePositionDialogRoot", () => {
  beforeEach(() => {
    mockHasContent = true;
    mockNavigateToStakeForAccount.mockClear();
  });

  describe("view model", () => {
    it("should stay hidden while no request is shown", () => {
      const { result } = setup([solanaAccount("a")]);

      expect(result.current.viewModel).toEqual({ kind: "hidden" });
    });

    it("should show the family content of a request on a wallet account", () => {
      const account = solanaAccount("b");
      const { result, open } = setup([account]);

      open(account.id);

      expect(result.current.viewModel).toMatchObject({
        kind: "position",
        account,
        isInWallet: true,
        phase: "open",
        request: { accountId: account.id, positionId: POSITION_ID, origin: "earn" },
      });
    });

    it("should stay hidden when the family has no content", () => {
      mockHasContent = false;
      const account = solanaAccount("c");
      const { result, open } = setup([account]);

      open(account.id);

      expect(result.current.viewModel).toEqual({ kind: "hidden" });
    });

    it("should mirror the request in the dialogs slice and clear it once released", () => {
      const account = solanaAccount("d");
      const { result, store, open } = setup([account]);
      expect(selectIsDialogOpen(store.getState(), "STAKE_POSITION")).toBe(false);

      open(account.id);
      expect(selectIsDialogOpen(store.getState(), "STAKE_POSITION")).toBe(true);

      const { request } = result.current.viewModel as { request: { id: number } };
      act(() => abandonStakePosition(request.id));
      expect(selectIsDialogOpen(store.getState(), "STAKE_POSITION")).toBe(false);
    });

    it("should answer without an action when the account is not in the wallet", async () => {
      const { result, open, answers } = setup([]);

      open("js:2:solana:unknown:");

      await flushPromises();

      expect(answers).toEqual([{ action: null }]);
      expect(result.current.viewModel).toEqual({ kind: "hidden" });
    });

    it("should show the not found state when the account leaves the wallet before the signature", () => {
      const account = solanaAccount("e");
      const { result, store, open } = setup([account]);
      open(account.id);

      act(() => {
        store.dispatch(removeAccount(account));
      });

      expect(result.current.viewModel).toMatchObject({
        kind: "accountRemoved",
        isOpen: true,
        ticker: "SOL",
        currencyName: solana.name,
      });
    });

    it("should keep the flow of a signed exit when the account leaves the wallet", () => {
      const account = solanaAccount("f");
      const { result, store, open } = setup([account]);
      open(account.id);
      const { request } = result.current.viewModel as { request: { id: number } };
      act(() => {
        commitStakePosition(request.id);
      });

      act(() => {
        store.dispatch(removeAccount(account));
      });

      expect(result.current.viewModel).toMatchObject({
        kind: "position",
        isInWallet: false,
        phase: "committed",
      });
      act(() => abandonStakePosition(request.id));
    });

    it("should dismiss the request when the user leaves the screen", async () => {
      const account = solanaAccount("g");
      const { result, open, answers } = setup([account]);
      open(account.id);

      act(() => result.current.navigate("/manager"));
      await flushPromises();

      expect(answers).toEqual([{ action: null }]);
    });

    it("should answer Earn more and leave the stake flow to Earn for its own requests", async () => {
      const account = solanaAccount("h");
      const { result, open, answers } = setup([account]);
      open(account.id);

      act(() => {
        if (result.current.viewModel.kind === "position") result.current.viewModel.onEarnMore();
      });

      await flushPromises();

      expect(answers).toEqual([{ action: "earnMore" }]);
      expect(mockNavigateToStakeForAccount).not.toHaveBeenCalled();
    });

    it("should open the stake flow of the wallet for a request of a wallet screen", () => {
      const account = solanaAccount("i");
      const { result } = renderHook(
        () => ({
          viewModel: useStakePositionDialogRootViewModel(),
          request: useStakePositionRequester("account"),
        }),
        { initialState: { accounts: [account] } },
      );
      act(() => {
        result.current.request({ accountId: account.id, positionId: POSITION_ID });
      });

      act(() => {
        if (result.current.viewModel.kind === "position") result.current.viewModel.onEarnMore();
      });

      expect(mockNavigateToStakeForAccount).toHaveBeenCalledWith(account, undefined, {
        source: "stake_position",
      });
    });

    it("should hide the not found state callbacks once the request is dismissed and released", () => {
      const account = solanaAccount("j");
      const { result, store, open } = setup([account]);
      open(account.id);
      act(() => {
        store.dispatch(removeAccount(account));
      });

      act(() => {
        if (result.current.viewModel.kind === "accountRemoved") {
          result.current.viewModel.onDismiss();
          result.current.viewModel.onHidden();
        }
      });

      expect(result.current.viewModel).toEqual({ kind: "hidden" });
    });
  });

  describe("view", () => {
    it("should render nothing while no request is shown", () => {
      render(<StakePositionDialogRoot />, { initialState: { accounts: [solanaAccount("k")] } });

      expect(screen.queryByTestId("family-content")).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("should render the family content of the request", () => {
      const account = solanaAccount("l");
      const Opener = () => {
        const request = useStakePositionRequester("earn");
        React.useEffect(() => {
          request({ accountId: account.id, positionId: POSITION_ID });
        }, [request]);
        return null;
      };

      render(
        <>
          <Opener />
          <StakePositionDialogRoot />
        </>,
        { initialState: { accounts: [account] } },
      );

      expect(screen.getByTestId("family-content")).toHaveTextContent(`${POSITION_ID} open`);
    });

    it("should render the not found state of a request whose account left the wallet", () => {
      const account = solanaAccount("m");
      const Opener = () => {
        const request = useStakePositionRequester("earn");
        React.useEffect(() => {
          request({ accountId: account.id, positionId: POSITION_ID });
        }, [request]);
        return null;
      };
      const view = render(
        <>
          <Opener />
          <StakePositionDialogRoot />
        </>,
        { initialState: { accounts: [account] } },
      );

      act(() => {
        view.store.dispatch(removeAccount(account));
      });

      expect(screen.getByRole("dialog")).toBeVisible();
      expect(screen.queryByTestId("family-content")).not.toBeInTheDocument();
    });
  });
});

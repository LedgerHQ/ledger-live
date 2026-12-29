/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/consistent-type-assertions */
import { addAccountsAction } from "@ledgerhq/live-common/account/addAccounts";
import { act, renderHook } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { useOnboardingNavigation } from "../hooks/useOnboardingNavigation";
import {
  createMockAccount,
  createMockCurrency,
  createMockNavigation,
  createMockOnboardResult,
} from "./test-utils";

describe("useOnboardingNavigation", () => {
  const mockDispatch = jest.fn();
  const mockParentNavigate = jest.fn();
  const mockRestoreNavigationSnapshot = jest.fn();
  const mockNavigation = {
    ...createMockNavigation(),
    getParent: jest.fn(() => ({
      navigate: mockParentNavigate,
    })),
  };
  const mockCryptoCurrency = createMockCurrency();
  const mockExistingAccounts = [createMockAccount({ id: "existing-1" })];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("navigateToSuccess", () => {
    it("keeps the add account flow the onboarding was started from", () => {
      const accountsToAdd = [createMockAccount({ id: "new-1" })];
      const mockRoute = { params: { addAccountFlow: NEW_ADD_ACCOUNT_FLOW } };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.navigateToSuccess();
      });

      expect(mockParentNavigate).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountsSuccess,
        params: {
          accountsToAdd,
          currency: mockCryptoCurrency,
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        },
      });
    });

    it("should navigate to AddAccountsSuccess screen", () => {
      const accountsToAdd = [createMockAccount({ id: "new-1" })];
      const mockRoute = { params: {} };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.navigateToSuccess();
      });

      expect(mockNavigation.getParent).toHaveBeenCalled();
      expect(mockParentNavigate).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountsSuccess,
        params: {
          accountsToAdd,
          currency: mockCryptoCurrency,
        },
      });
    });
  });

  describe("finishOnboarding", () => {
    it("should dispatch addAccountsAction for normal onboarding", () => {
      const accountsToAdd = [
        createMockAccount({ id: "new-1", used: true }),
        createMockAccount({ id: "new-2", used: false }),
      ];
      const onboardResult = createMockOnboardResult({
        account: createMockAccount({ id: "onboarded-1" }),
        partyId: "party-123",
      });
      const mockRoute = { params: {} };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        addAccountsAction({
          existingAccounts: mockExistingAccounts,
          scannedAccounts: [createMockAccount({ id: "new-1", used: true }), onboardResult.account],
          selectedIds: ["new-1", onboardResult.account.id],
          renamings: {},
        }),
      );
      expect(mockParentNavigate).toHaveBeenCalled();
    });

    it("should carry account renames onto the onboarded account id and kept accounts", () => {
      const usedAccount = createMockAccount({ id: "used-1", used: true });
      const pendingAccount = createMockAccount({ id: "pre-onboard-1", used: false });
      const onboardResult = createMockOnboardResult({
        account: createMockAccount({ id: "onboarded-party-1" }),
        partyId: "party-123",
      });
      const mockRoute = {
        params: {
          renamings: {
            "used-1": "Main",
            "pre-onboard-1": "Savings",
          },
        },
      };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd: [usedAccount, pendingAccount],
          accountToOnboard: pendingAccount,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        addAccountsAction({
          existingAccounts: mockExistingAccounts,
          scannedAccounts: [usedAccount, onboardResult.account],
          selectedIds: [usedAccount.id, onboardResult.account.id],
          renamings: {
            "used-1": "Main",
            "onboarded-party-1": "Savings",
          },
        }),
      );
    });

    it("should keep already-onboarded (unfunded) Canton accounts instead of dropping them", () => {
      // Re-adding a previously-onboarded account alongside onboarding a new one: the re-added
      // party is unfunded (used=false) but exists on-chain (isOnboarded=true) and must be kept.
      const onboardedUnfunded = createMockAccount({
        id: "onboarded-unfunded",
        used: false,
        cantonResources: {
          isOnboarded: true,
          instrumentUtxoCounts: {},
          pendingTransferProposals: [],
        },
      } as any);
      const accountsToAdd = [onboardedUnfunded];
      const onboardResult = createMockOnboardResult({
        account: createMockAccount({ id: "newly-onboarded" }),
        partyId: "party-123",
      });
      const mockRoute = { params: {} };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        addAccountsAction({
          existingAccounts: mockExistingAccounts,
          scannedAccounts: [onboardedUnfunded, onboardResult.account],
          selectedIds: [onboardedUnfunded.id, onboardResult.account.id],
          renamings: {},
        }),
      );
    });

    it("should navigate to success screen for normal onboarding", () => {
      const accountsToAdd = [createMockAccount({ id: "new-1", used: true })];
      const onboardResult = createMockOnboardResult();
      const mockRoute = { params: {} };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockParentNavigate).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountsSuccess,
        params: {
          accountsToAdd,
          currency: mockCryptoCurrency,
        },
      });
    });

    it("should merge account data for reonboarding", () => {
      const accountToReonboard = createMockAccount({
        id: "reonboard-1",
        balance: { toNumber: () => 100 },
      } as any);
      const onboardResult = createMockOnboardResult({
        account: createMockAccount({ id: "onboarded-1" }),
        partyId: "party-123",
      });
      const accountsToAdd = [createMockAccount({ id: "other-1" })];
      const mockRoute = {
        params: {
          isReonboarding: true,
          accountToReonboard,
        },
      };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd,
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        addAccountsAction({
          existingAccounts: mockExistingAccounts,
          scannedAccounts: [
            {
              ...accountToReonboard,
              ...onboardResult.account,
              id: accountToReonboard.id,
            },
          ],
          selectedIds: [accountToReonboard.id],
          renamings: {},
        }),
      );
    });

    it("should restore navigation snapshot for reonboarding with restoreState", () => {
      const accountToReonboard = createMockAccount({ id: "reonboard-1" });
      const onboardResult = createMockOnboardResult();
      const restoreState = { some: "state" };
      const mockRoute = {
        params: {
          isReonboarding: true,
          accountToReonboard,
          restoreState,
        },
      };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd: [],
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockRestoreNavigationSnapshot).toHaveBeenCalledWith(mockNavigation, restoreState);
      expect(mockNavigation.goBack).not.toHaveBeenCalled();
    });

    it("should go back for reonboarding without restoreState", () => {
      const accountToReonboard = createMockAccount({ id: "reonboard-1" });
      const onboardResult = createMockOnboardResult();
      const mockRoute = {
        params: {
          isReonboarding: true,
          accountToReonboard,
        },
      };

      const { result } = renderHook(() =>
        useOnboardingNavigation({
          navigation: mockNavigation as any,
          route: mockRoute as any,
          accountsToAdd: [],
          cryptoCurrency: mockCryptoCurrency,
          dispatch: mockDispatch,
          existingAccounts: mockExistingAccounts,
          restoreNavigationSnapshot: mockRestoreNavigationSnapshot,
        }),
      );

      act(() => {
        result.current.finishOnboarding(onboardResult);
      });

      expect(mockNavigation.goBack).toHaveBeenCalled();
      expect(mockRestoreNavigationSnapshot).not.toHaveBeenCalled();
    });
  });
});

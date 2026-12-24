import type { AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import type {
  ICPAccount,
  ICPNeuron,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/internet_computer/types";
import { useICPNeuronById } from "@ledgerhq/live-common/families/internet_computer/react";
import invariant from "invariant";
import { useCallback } from "react";
import { ScreenName } from "~/const";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";

type ActionRoute = {
  name: string;
  params: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    neuronId: string;
    transaction: Transaction;
  };
};

type Navigation = {
  navigate: (screen: string, params: Record<string, unknown>) => void;
  // Returning to a step is `popTo`: `navigate` pushes a second copy of a screen already in the
  // stack. Named to the one screen this hook goes back to, because the real signature pairs each
  // screen with its own params and so cannot be widened to a string.
  popTo: (
    screen: ScreenName.InternetComputerNeuronList,
    params: { accountId: AnyAccountId; parentId?: AccountId },
  ) => void;
};

/**
 * Everything an action screen needs: the account, the neuron it addresses, and a live bridge
 * transaction seeded from the one its caller built.
 *
 * There is no stepper on mobile, so the transaction travels in route params and each screen re-runs
 * validation against the bridge. Screens only patch their own field — the transaction type and
 * neuron id were set when the action was chosen.
 */
export function useNeuronAction(navigation: Navigation, route: ActionRoute) {
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "internet_computer account required");

  const icpAccount = account as ICPAccount;
  const neuron: ICPNeuron | undefined = useICPNeuronById(icpAccount, route.params.neuronId);
  const bridge = useAccountBridge<Transaction>(icpAccount);

  const { transaction, updateTransaction, status, bridgePending, bridgeError } =
    useBridgeTransaction<Transaction>(bridge, () => ({
      account: icpAccount,
      transaction: route.params.transaction,
    }));

  const continueToDevice = useCallback(
    () =>
      navigation.navigate(ScreenName.InternetComputerNeuronSelectDevice, {
        ...route.params,
        transaction,
        status,
      }),
    [navigation, route.params, status, transaction],
  );

  // Every one of these screens names one neuron, so a neuron that has left the snapshot leaves the
  // screen with nothing to show and nothing worth signing. Built here so each screen only has to
  // render the shared MissingNeuron, and so a screen added later cannot forget the way out.
  const backToList = useCallback(
    () =>
      navigation.popTo(ScreenName.InternetComputerNeuronList, {
        accountId: route.params.accountId,
        parentId: route.params.parentId,
      }),
    [navigation, route.params.accountId, route.params.parentId],
  );

  return {
    account: icpAccount,
    neuron,
    backToList,
    // Exposed for the one case that cannot wait for `updateTransaction`: a screen that patches the
    // transaction and hands it straight to the next screen needs the patched value now, not after
    // the state settles.
    bridge,
    transaction,
    updateTransaction,
    status: status as TransactionStatus,
    bridgePending,
    bridgeError,
    continueToDevice,
  };
}

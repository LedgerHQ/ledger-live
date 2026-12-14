import { useEffect, useState } from "react";
import { useTransactionsAlertsToolLabels } from "../../copy/useTransactionsAlertsToolLabels";
import type {
  TransactionsAlertsToolChain,
  TransactionsAlertsToolProps,
} from "./TransactionsAlertsTool.types";

export function useTransactionsAlertsToolViewModel({
  isFeatureEnabled,
  isNotificationsEnabled,
  chainwatchBaseUrl,
  fetchChains,
}: TransactionsAlertsToolProps) {
  const { featureFlagOn, featureFlagOff, notificationsOn, notificationsOff, ...labels } =
    useTransactionsAlertsToolLabels();
  const [chains, setChains] = useState<readonly TransactionsAlertsToolChain[]>([]);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!fetchChains) return;
    let cancelled = false;
    setHasError(false);
    fetchChains()
      .then(result => {
        if (!cancelled) setChains(result);
      })
      .catch(() => {
        if (cancelled) return;
        setChains([]);
        setHasError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchChains]);

  return {
    ...labels,
    hasError,
    statuses: [
      {
        id: "featureFlag",
        label: isFeatureEnabled ? featureFlagOn : featureFlagOff,
        appearance: isFeatureEnabled ? ("success" as const) : ("error" as const),
      },
      {
        id: "notifications",
        label: isNotificationsEnabled ? notificationsOn : notificationsOff,
        appearance: isNotificationsEnabled ? ("success" as const) : ("error" as const),
      },
    ],
    chainwatchBaseUrl,
    chains: chains.map(({ id, account }) => ({
      id,
      registeredAccount: account ? JSON.stringify(account, null, 2) : undefined,
    })),
  };
}

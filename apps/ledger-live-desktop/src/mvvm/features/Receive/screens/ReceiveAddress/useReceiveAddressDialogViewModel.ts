import { useCallback, useMemo } from "react";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { accountsSlice } from "@domain/entity-account";
import {
  buildHtmlDisplaySegments,
  type HtmlLinkSegment,
} from "@ledgerhq/live-common/hooks/useHtmlLinkSegments";
import { useFilteredServiceStatus } from "@ledgerhq/live-common/notifications/ServiceStatusProvider/index";
import {
  closeReceiveAddressDialog,
  type ReceiveAddressProps,
  type ReceiveAddressDialogTarget,
  type ReceiveFamilyConfigPort,
  useReceiveNetwork,
} from "@features/flow-receive";
import { useFeatureFlags } from "@features/platform-feature-flags";
import { isAddressSanctioned } from "@ledgerhq/ledger-wallet-framework/sanction/index";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useCopyToClipboard } from "LLD/hooks/useCopyToClipboard";
import { useLLDCoinFamily } from "~/renderer/families";
import type { State } from "~/renderer/reducers";
import { VerifyAddressExecutorLWD } from "../../verifyAddressIntent/VerifyAddressExecutorLWD";

const toIncidentTextPart = (segment: HtmlLinkSegment) =>
  segment.type === "link" ? { text: segment.label, url: segment.href } : { text: segment.content };

const toIncidentTextParts = (html: string | undefined) =>
  html === undefined ? undefined : buildHtmlDisplaySegments(html).map(toIncidentTextPart);

const { selectAccountEntry, selectAccountDerivationTag } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

/** What only the desktop app gives the receive address screen. */
export function useReceiveAddressDialogViewModel({
  accountUUID,
  assetId,
  source,
}: ReceiveAddressDialogTarget): ReceiveAddressProps {
  const dispatch = useDispatch();
  const onClose = useCallback(() => dispatch(closeReceiveAddressDialog()), [dispatch]);
  const onCopyAddress = useCopyToClipboard();

  const { asset, network } = useReceiveNetwork(assetId);
  const token = asset?.type === "TokenCurrency" ? asset : undefined;
  const { receiveAddressConfig, receiveGateAction } = useLLDCoinFamily(network?.family);
  const entry = useSelector(state => selectAccountEntry(state, accountUUID));
  const accountCurrency = entry && findCryptoCurrencyById(entry.descriptor.network);
  const accountId = entry?.legacyId;
  const derivationTag = useSelector(state => selectAccountDerivationTag(state, accountUUID));
  const { incidents } = useFilteredServiceStatus({
    tickers: network ? [network.ticker] : [],
    entryPoint: "flow",
  });
  const serviceIncidents = useMemo(
    () =>
      incidents.map(incident => ({
        title: incident.name,
        description: toIncidentTextParts(incident.incident_updates?.[0]?.body),
      })),
    [incidents],
  );
  const checkAddressSanctioned = useMemo(
    () => accountCurrency && ((address: string) => isAddressSanctioned(accountCurrency, address)),
    [accountCurrency],
  );
  const featureFlags = useFeatureFlags();

  const getFamilyConfig = useMemo<ReceiveFamilyConfigPort | undefined>(
    () =>
      receiveAddressConfig &&
      (input => receiveAddressConfig({ ...input, featureFlags, derivationTag })),
    [receiveAddressConfig, featureFlags, derivationTag],
  );

  const onResolveGate = useMemo(
    () =>
      receiveGateAction && accountId
        ? () => {
            onClose();
            receiveGateAction({ accountId, token, dispatch });
          }
        : undefined,
    [receiveGateAction, accountId, onClose, token, dispatch],
  );

  return {
    accountUUID,
    assetId,
    source,
    onClose,
    onCopyAddress,
    VerifyAddressExecutor: VerifyAddressExecutorLWD,
    getFamilyConfig,
    serviceIncidents,
    onResolveGate,
    checkAddressSanctioned,
  };
}

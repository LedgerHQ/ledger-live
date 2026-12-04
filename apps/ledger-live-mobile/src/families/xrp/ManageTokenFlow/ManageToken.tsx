import React, { useState } from "react";
import { Linking, Pressable, ScrollView } from "react-native";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardFooter,
  CardFooterActions,
  CardHeader,
  CardLeading,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Account } from "@ledgerhq/types-live";
import { isMaxTrustLimit } from "@ledgerhq/live-common/families/xrp/logicPublic";
import {
  type RemoveBlocker,
  getFrozenTokens,
  getRemoveBlocker,
  isFrozenToken,
} from "@ledgerhq/live-common/families/xrp/tokens";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import { formatAddress } from "@ledgerhq/live-common/utils/addressUtils";
import { TrackScreen } from "@shared/analytics-react";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { InfoSheet } from "../components/InfoSheet";
import { FrozenTokensBanner } from "../components/FrozenTokensBanner";
import { DetailRow } from "../components/DetailRow";
import { LockedAmount } from "../components/LockedAmount";
import { ValueSkeleton } from "../components/ValueSkeleton";
import { useIssuerFee } from "../components/useTokenNetworkData";
import DeleteTokenSheets from "./DeleteTokenSheets";
import { type Props, useManageTokenViewModel } from "./useManageTokenViewModel";

const BLOCKER_KEYS: Record<RemoveBlocker, string> = {
  pending: "xrp.manageAssets.removalPending",
  frozen: "xrp.manageAssets.frozen",
  notAuthorized: "xrp.manageAssets.notAuthorized",
};

function TransferFee(props: Readonly<{ token: TokenCurrency }>) {
  const { t } = useTranslation();
  const issuerFee = useIssuerFee(props.token);

  if (issuerFee.isError) {
    return t("xrp.manageAssets.transferFeeUnavailable");
  }

  if (issuerFee.value) {
    return issuerFee.value;
  }

  return <ValueSkeleton testID="xrp-manage-asset-transfer-fee-loading" />;
}

function IssuerLink(props: Readonly<{ token: TokenCurrency; explorerUrl?: string }>) {
  const { explorerUrl } = props;
  const description = (
    <CardContentDescription>{formatAddress(props.token.contractAddress)}</CardContentDescription>
  );

  if (!explorerUrl) return description;

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => Linking.openURL(explorerUrl)}
      testID={`xrp-manage-asset-issuer-link-${props.token.id}`}
    >
      {description}
    </Pressable>
  );
}

// A disabled button takes no press: the trigger around it shows why it is disabled
function DeleteButton(
  props: Readonly<{
    tokenId: string;
    blocker?: RemoveBlocker;
    onPress: () => void;
  }>,
) {
  const { t } = useTranslation();
  const [isReasonOpen, setIsReasonOpen] = useState(false);

  const testID = `xrp-manage-asset-delete-${props.tokenId}`;
  const label = t("xrp.manageAssets.delete");

  if (!props.blocker) {
    return (
      <Button appearance="base" size="sm" lx={{ flex: 1 }} onPress={props.onPress} testID={testID}>
        {label}
      </Button>
    );
  }

  return (
    <>
      <Pressable
        style={{ flex: 1 }}
        onPress={() => setIsReasonOpen(true)}
        testID={`${testID}-reason`}
      >
        <Button appearance="base" size="sm" isFull disabled testID={testID}>
          {label}
        </Button>
      </Pressable>
      <InfoSheet
        isOpen={isReasonOpen}
        onClose={() => setIsReasonOpen(false)}
        info={t(BLOCKER_KEYS[props.blocker])}
      />
    </>
  );
}

function TokenCard(
  props: Readonly<{
    account: Account;
    tokenAccount: XrpTokenAccount;
    onEdit: (tokenAccount: XrpTokenAccount) => void;
    onDelete: (tokenAccount: XrpTokenAccount) => void;
  }>,
) {
  const { t } = useTranslation();

  const { token, xrpResources } = props.tokenAccount;
  const isIou = token.tokenType === "iou";
  const limit = xrpResources?.limit;
  const currency = props.account.currency;
  const explorerUrl = getAddressExplorer(getDefaultExplorerView(currency), token.contractAddress);

  // A testnet has no network icon: badge it with its mainnet's
  const networkId = currency.isTestnetFor ?? currency.id;

  return (
    <Card type="info" testID={`xrp-manage-asset-${token.id}`}>
      <CardHeader>
        <CardLeading>
          <CryptoIcon ledgerId={token.id} ticker={token.ticker} network={networkId} size={40} />
          <CardContent>
            <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
              <CardContentTitle>{token.name}</CardContentTitle>
              {isFrozenToken(props.tokenAccount, props.account) ? (
                <Tag
                  appearance="gray"
                  size="sm"
                  label={t("xrp.manageAssets.frozenTag")}
                  testID="xrp-manage-assets-frozen-tag"
                />
              ) : null}
            </Box>
            <IssuerLink token={token} explorerUrl={explorerUrl} />
          </CardContent>
        </CardLeading>
      </CardHeader>
      <CardFooter>
        <Box lx={{ gap: "s12" }}>
          <DetailRow
            size="sm"
            label={t("xrp.manageAssets.tokenType")}
            info={t("xrp.manageAssets.tokenTypeInfo")}
          >
            {isIou ? t("xrp.manageAssets.iou") : t("xrp.manageAssets.mpt")}
          </DetailRow>
          <DetailRow
            size="sm"
            label={t("xrp.manageAssets.transferFee")}
            info={t("xrp.manageAssets.transferFeeInfo")}
          >
            <TransferFee token={token} />
          </DetailRow>
          <DetailRow
            size="sm"
            label={t("xrp.manageAssets.lockedAmount")}
            info={t("xrp.manageAssets.lockedAmountInfo")}
          >
            <LockedAmount
              currency={currency}
              typography="body3"
              loadingTestID="xrp-manage-asset-locked-amount-loading"
            />
          </DetailRow>
          {isIou && limit ? (
            <DetailRow
              size="sm"
              label={t("xrp.tokenSettings.balanceLimit")}
              info={t("xrp.manageAssets.balanceLimitInfo")}
            >
              {isMaxTrustLimit(limit) ? (
                t("xrp.tokenSettings.maximum")
              ) : (
                <CurrencyUnitValue unit={token.units[0]} value={limit} showCode />
              )}
            </DetailRow>
          ) : null}
          {isIou ? (
            <DetailRow
              size="sm"
              label={t("xrp.rippling.label")}
              info={t("xrp.manageAssets.ripplingInfo")}
            >
              {xrpResources?.isRippling
                ? t("xrp.rippling.activated")
                : t("xrp.rippling.deactivated")}
            </DetailRow>
          ) : null}
        </Box>
        <CardFooterActions>
          {isIou ? (
            <Button
              appearance="gray"
              size="sm"
              lx={{ flex: 1 }}
              onPress={() => props.onEdit(props.tokenAccount)}
              testID={`xrp-manage-asset-edit-${token.id}`}
            >
              {t("xrp.manageAssets.edit")}
            </Button>
          ) : null}
          <DeleteButton
            tokenId={token.id}
            blocker={getRemoveBlocker(props.account, props.tokenAccount)}
            onPress={() => props.onDelete(props.tokenAccount)}
          />
        </CardFooterActions>
      </CardFooter>
    </Card>
  );
}

export default function ManageToken(props: Props) {
  const { t } = useTranslation();

  const styles = useStyleSheet(
    theme => ({ list: { padding: theme.spacings.s16, gap: theme.spacings.s24 } }),
    [],
  );

  const viewModel = useManageTokenViewModel(props);
  const { account, tokenAccounts, deleting } = viewModel;
  if (!account) return null;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen category="XrpManageTokenFlow" name="ManageToken" />
      <ScrollView contentContainerStyle={styles.list}>
        <FrozenTokensBanner tokens={getFrozenTokens(tokenAccounts, account)} />
        {tokenAccounts.length === 0 ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            {t("xrp.manageAssets.empty")}
          </Text>
        ) : (
          tokenAccounts.map(tokenAccount => (
            <TokenCard
              key={tokenAccount.id}
              account={account}
              tokenAccount={tokenAccount}
              onEdit={viewModel.onEdit}
              onDelete={viewModel.onDelete}
            />
          ))
        )}
      </ScrollView>
      {deleting ? (
        <DeleteTokenSheets
          key={deleting.id}
          account={account}
          tokenAccount={deleting}
          onSuccess={viewModel.onDeleteSuccess}
          onDone={viewModel.onDeleteDone}
        />
      ) : null}
    </SafeAreaView>
  );
}

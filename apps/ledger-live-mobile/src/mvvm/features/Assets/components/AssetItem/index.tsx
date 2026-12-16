import React, { useMemo } from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { Asset } from "~/types/asset";
import CurrencyIcon from "~/components/CurrencyIcon";
import BigNumber from "bignumber.js";
import CounterValue from "~/components/CounterValue";
import Delta from "~/components/Delta";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import { usePortfolioForAccounts } from "~/hooks/portfolio";

interface AssetItemProps {
  asset: Asset;
  balance: BigNumber;
}

const AssetItem: React.FC<AssetItemProps> = ({ asset, balance }) => {
  const currency = asset.currency;

  const portfolio = usePortfolioForAccounts(asset.accounts);
  const countervalueChange = useMemo(() => {
    return portfolio.countervalueChange;
  }, [portfolio]);

  return (
    <>
      <CurrencyIcon currency={currency} size={40} />
      <Box lx={{ flex: 1, flexShrink: 1 }} testID={`assetItem-${currency.name}`}>
        <Text
          numberOfLines={1}
          typography="body1SemiBold"
          lx={{ color: "base", flexShrink: 1 }}
          testID={`assetItem-${currency.name}-name`}
        >
          {currency.name}
        </Text>
        <Text
          numberOfLines={1}
          typography="body2"
          lx={{ color: "muted", flexShrink: 1 }}
          testID={`assetItem-${currency.name}-ticker`}
        >
          <CurrencyUnitValue showCode unit={currency?.units?.[0]} value={balance} />
        </Text>
      </Box>
      <Box lx={{ alignItems: "flex-end" }}>
        <Text
          typography="body1SemiBold"
          lx={{ color: "base" }}
          testID={`assetItem-${currency.name}-balance`}
        >
          <CounterValue currency={currency} value={balance} joinFragmentsSeparator="" />
        </Text>
        <Delta
          percent
          show0Delta={balance.toNumber() !== 0}
          fallbackToPercentPlaceholder
          valueChange={countervalueChange}
          testID={`assetItem-${currency.name}-delta`}
        />
      </Box>
    </>
  );
};

export default AssetItem;

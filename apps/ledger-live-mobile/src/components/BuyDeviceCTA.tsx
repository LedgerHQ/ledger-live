import React, { useCallback } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@ledgerhq/native-ui";
import { Trans } from "~/context/Locale";
import { useFeature } from "@features/platform-feature-flags";
import { useNavigation } from "@react-navigation/native";

import { urls } from "~/utils/urls";
import { NavigatorName, ScreenName } from "~/const";

type LinkProps = {
  children?: React.ReactNode;
  onPress: () => void;
};

const BuyNowLink = ({ children, onPress }: LinkProps) => (
  <Pressable testID="buy-device-cta" accessibilityRole="link" onPress={onPress}>
    <Text variant="paragraph" fontWeight="semiBold" color="primary.c90">
      {children}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
  },
});

const BuyDeviceCTA: React.FC<Record<string, never>> = () => {
  const buyDeviceFromLive = useFeature("buyDeviceFromLive");
  const navigation = useNavigation();

  const onBuyDevicePress = useCallback(() => {
    if (buyDeviceFromLive?.enabled) {
      navigation.navigate(NavigatorName.BuyDevice, {
        screen: ScreenName.PurchaseDevice,
      });
    } else {
      Linking.openURL(urls.buyNanoX);
    }
  }, [navigation, buyDeviceFromLive?.enabled]);

  return (
    <View style={styles.row}>
      <Trans
        i18nKey="manager.selectDevice.buyDeviceCTA"
        components={[
          <Text key="label" variant="paragraph" fontWeight="semiBold" />,
          <BuyNowLink key="link" onPress={onBuyDevicePress} />,
        ]}
      />
    </View>
  );
};

export default BuyDeviceCTA;

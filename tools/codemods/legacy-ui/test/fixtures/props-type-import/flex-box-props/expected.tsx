import { Text } from "react-native";
import Animated from "react-native-reanimated";
import type { FlexBoxProps } from "@ledgerhq/native-ui/components/Layout/Flex/index";

export type Props = FlexBoxProps;

export const Fixture = () => (
  <Animated.ScrollView style={{ marginTop: 4 }}>
    <Text>content</Text>
  </Animated.ScrollView>
);

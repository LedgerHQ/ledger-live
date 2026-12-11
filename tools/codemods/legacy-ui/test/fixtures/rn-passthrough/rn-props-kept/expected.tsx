import { Text } from "react-native";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Animated.ScrollView
    testID="screen"
    accessibilityLabel="screen"
    aria-hidden={false}
    pointerEvents="box-none"
    onLayout={() => undefined}
    contentContainerStyle={{ padding: 4 }}
    showsHorizontalScrollIndicator={false}
  >
    <Text>content</Text>
  </Animated.ScrollView>
);

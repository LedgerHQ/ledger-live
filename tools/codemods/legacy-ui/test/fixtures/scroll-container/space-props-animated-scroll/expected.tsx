import { Text } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";

export const Fixture = () => {
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => {
    offset.value = event.contentOffset.y;
  });
  return (
    <Animated.ScrollView
      style={{ marginTop: 8, paddingLeft: 16, paddingRight: 16, marginBottom: -4 }}
      testID="list"
      accessibilityLabel="scrolling list"
      showsVerticalScrollIndicator={false}
      horizontal={false}
      onScroll={onScroll}
    >
      <Text>content</Text>
    </Animated.ScrollView>
  );
};

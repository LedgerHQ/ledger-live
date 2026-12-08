import { Text } from "react-native";
import Animated, { useSharedValue } from "react-native-reanimated";

export const Fixture = () => {
  const offset = useSharedValue(0);
  return (
    <Animated.ScrollView style={{ marginLeft: 4, marginRight: 4 }} scrollEnabled={false}>
      <Text>content</Text>
    </Animated.ScrollView>
  );
};

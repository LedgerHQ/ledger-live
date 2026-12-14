import { Text } from "react-native";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Animated.ScrollView style={{ marginLeft: "auto", marginRight: 4 }}>
    <Text>content</Text>
  </Animated.ScrollView>
);

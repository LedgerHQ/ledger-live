import { Text } from "react-native";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Animated.ScrollView style={{ marginLeft: "10%", marginRight: "10%" }}>
    <Text>content</Text>
  </Animated.ScrollView>
);

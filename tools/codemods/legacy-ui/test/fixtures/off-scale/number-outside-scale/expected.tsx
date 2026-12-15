import { Text } from "react-native";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Animated.ScrollView style={{ marginTop: 8, marginBottom: 20, paddingTop: 1.5 }}>
    <Text>content</Text>
  </Animated.ScrollView>
);

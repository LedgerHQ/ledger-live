import { Text } from "react-native";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <>
    <Animated.ScrollView
      style={{ marginTop: 8, marginBottom: 4 }} // top
      testID="first"
    >
      <Text>content</Text>
    </Animated.ScrollView>
    <Animated.ScrollView
      style={{ marginTop: 8, marginBottom: 4 }} // top
    >
      <Text>content</Text>
    </Animated.ScrollView>
  </>
);

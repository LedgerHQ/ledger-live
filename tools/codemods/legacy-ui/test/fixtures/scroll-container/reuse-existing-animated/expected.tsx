import { Text } from "react-native";
import Reanimated, { useSharedValue } from "react-native-reanimated";

export const Fixture = () => {
  const AnimatedView = Reanimated.View;
  const offset = useSharedValue(0);
  return (
    <AnimatedView>
      <Reanimated.ScrollView style={{ padding: 12 }} onScroll={() => offset}>
        <Text>content</Text>
      </Reanimated.ScrollView>
    </AnimatedView>
  );
};

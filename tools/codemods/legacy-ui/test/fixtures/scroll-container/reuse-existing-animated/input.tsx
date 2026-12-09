import { Text } from "react-native";
import Reanimated, { useSharedValue } from "react-native-reanimated";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => {
  const AnimatedView = Reanimated.View;
  const offset = useSharedValue(0);
  return (
    <AnimatedView>
      <ScrollContainer p={4} onScroll={() => offset}>
        <Text>content</Text>
      </ScrollContainer>
    </AnimatedView>
  );
};

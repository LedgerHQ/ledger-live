import { Animated, Text } from "react-native";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => {
  const value = new Animated.Value(0);
  return (
    <ScrollContainer mt={2} onScroll={() => value}>
      <Text>content</Text>
    </ScrollContainer>
  );
};

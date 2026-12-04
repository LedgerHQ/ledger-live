import { Text } from "react-native";
import Animated from "react-native-reanimated";
import { ScrollContainer } from "@ledgerhq/native-ui";

const AnimatedScroll = Animated.createAnimatedComponent(ScrollContainer);

export const Fixture = () => (
  <AnimatedScroll mt={2}>
    <Text>content</Text>
  </AnimatedScroll>
);

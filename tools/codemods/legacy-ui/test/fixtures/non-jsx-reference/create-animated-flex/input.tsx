import Animated from "react-native-reanimated";
import { Flex } from "@ledgerhq/native-ui";

const AnimatedFlex = Animated.createAnimatedComponent(Flex);

export const Fixture = () => (
  <AnimatedFlex mt={2}>
    <Flex mt={3} />
  </AnimatedFlex>
);

import Animated from "react-native-reanimated";
import { Flex } from "@ledgerhq/native-ui";
import { Box } from "@ledgerhq/lumen-ui-rnative";

const AnimatedFlex = Animated.createAnimatedComponent(Flex);

export const Fixture = () => (
  <AnimatedFlex mt={2}>
    <Box lx={{ marginTop: "s8" }} />
  </AnimatedFlex>
);

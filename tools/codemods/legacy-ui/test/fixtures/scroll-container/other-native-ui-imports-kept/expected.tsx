import { Text } from "react-native";
import { Box } from "@ledgerhq/native-ui";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Box>
    <Animated.ScrollView style={{ marginLeft: 2 }}>
      <Text>content</Text>
    </Animated.ScrollView>
  </Box>
);

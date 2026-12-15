import { Text } from "react-native";
import { Box as LumenView } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <LumenView lx={{ marginTop: "s8" }}>
    <LumenView>
      <Text>content</Text>
    </LumenView>
  </LumenView>
);

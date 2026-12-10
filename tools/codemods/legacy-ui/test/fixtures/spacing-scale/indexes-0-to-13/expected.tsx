import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box>
    <Box lx={{ marginTop: "s0", marginRight: "s2", marginBottom: "s4", marginLeft: "s8" }} />
    <Box lx={{ paddingTop: "s12", paddingRight: "s14", paddingBottom: "s16" }} />
    <Box lx={{ paddingLeft: "s24", margin: "s32" }} />
    <Box lx={{ padding: "s40", marginLeft: "s48", marginRight: "s48" }} />
    <Box lx={{ paddingTop: "s64", paddingBottom: "s64", marginLeft: "s80", marginRight: "s80" }} />
    <Box lx={{ paddingTop: "s96", paddingBottom: "s96" }} />
    <Text>content</Text>
  </Box>
);

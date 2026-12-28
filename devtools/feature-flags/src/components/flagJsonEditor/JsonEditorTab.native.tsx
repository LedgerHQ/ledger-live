import { Keyboard } from "react-native";
import { Box, Button, Clipboard, Divider, Tag, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";

export interface JsonEditorTabProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly isValidJson: boolean;
}

export function JsonEditorTab({ value, onChange, isValidJson }: JsonEditorTabProps) {
  return (
    <>
      <Box lx={{ padding: "s12" }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          multiline
          minLines={8}
          autoCapitalize="none"
          autoCorrect={false}
          inputStyle={{ fontFamily: "monospace" }}
          status={isValidJson ? undefined : "error"}
          hideClearButton
        />
      </Box>
      <Divider />
      <Box
        lx={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: "s12",
          paddingVertical: "s8",
        }}
      >
        {isValidJson ? (
          <Text typography="body4" lx={{ color: "muted" }}>
            Valid JSON
          </Text>
        ) : (
          <Tag size="sm" appearance="error" label="Invalid JSON" />
        )}
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
          <Clipboard
            value={value}
            render={({ handleCopy, Icon, isCopied }) => (
              <Button appearance="no-background" size="sm" icon={Icon} onPress={handleCopy}>
                {isCopied ? "Copied" : "Copy"}
              </Button>
            )}
          />
          <Button appearance="no-background" size="sm" onPress={() => Keyboard.dismiss()}>
            Done
          </Button>
        </Box>
      </Box>
    </>
  );
}

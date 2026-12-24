import { memo, useState } from "react";
import { Pressable } from "react-native";
import { Box, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { extraDataOf, formatData, type LogEntry } from "../model/logEntry";

const MONOSPACE = { fontFamily: "Menlo" } as const;

/** Press it to see its data, which is too long to format for every row. */
export const LogRow = memo(function LogRow({ entry }: Readonly<{ entry: LogEntry }>) {
  const [isOpen, setIsOpen] = useState(false);
  const extra = extraDataOf(entry);

  return (
    <Pressable
      disabled={!extra}
      accessibilityRole={extra ? "button" : undefined}
      accessibilityState={extra ? { expanded: isOpen } : undefined}
      onPress={() => setIsOpen(open => !open)}
    >
      <Box lx={{ paddingHorizontal: "s16", paddingVertical: "s12", gap: "s8" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Tag appearance="gray" size="sm" label={entry.type || "log"} />
          <Text typography="body3" lx={{ color: "muted" }}>
            {entry.time}
          </Text>
        </Box>
        <Text typography="body3" lx={{ color: "base" }} style={MONOSPACE}>
          {entry.message}
        </Text>
        {extra ? (
          <Text typography="body3" selectable={isOpen} lx={{ color: "muted" }} style={MONOSPACE}>
            {isOpen ? formatData(extra) : "+ data"}
          </Text>
        ) : null}
      </Box>
    </Pressable>
  );
});

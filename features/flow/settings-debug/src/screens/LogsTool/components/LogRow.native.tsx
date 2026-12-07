import React, { memo, useMemo } from "react";
import { Box, Tag, Text } from "@ledgerhq/lumen-ui-rnative";

const MONOSPACE = { fontFamily: "Menlo" } as const;

type LogRowProps = Readonly<{
  type: string;
  time: string;
  message?: string;
  data?: unknown;
}>;

export const LogRow = memo(function LogRow({ type, time, message, data }: LogRowProps) {
  const formattedData = useMemo(() => (data ? JSON.stringify(data, null, 2) : undefined), [data]);

  return (
    <Box lx={{ paddingHorizontal: "s16", paddingVertical: "s12", gap: "s8" }}>
      <Box lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Tag appearance="gray" size="sm" label={type} />
        <Text typography="body3" lx={{ color: "muted" }}>
          {time}
        </Text>
      </Box>
      <Text typography="body3" selectable lx={{ color: "base" }} style={MONOSPACE}>
        {message}
      </Text>
      {formattedData ? (
        <Text typography="body3" selectable lx={{ color: "muted" }} style={MONOSPACE}>
          {formattedData}
        </Text>
      ) : null}
    </Box>
  );
});

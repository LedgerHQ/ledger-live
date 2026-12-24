import { useMemo, useState } from "react";
import { FlatList } from "react-native";
import { Box, Button, Divider, SearchInput, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { LogRow } from "../components/LogRow";
import { useLiveLogs } from "../hooks/useLiveLogs";
import { searchLogs } from "../model/filterLogs";
import type { LogEntry } from "../model/logEntry";
import type { LogsToolProps } from "./Logs.types";
import { copy, statusLabels } from "./copy";

const keyOf = ({ index }: LogEntry) => String(index);
const renderLog = ({ item }: { item: LogEntry }) => <LogRow entry={item} />;

export function Logs({ live, onExport }: LogsToolProps) {
  const [query, setQuery] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const { status, entries } = useLiveLogs(live, isPaused);
  const rows = useMemo(() => searchLogs(entries, query), [entries, query]);

  return (
    <Box lx={{ flex: 1 }}>
      <Box lx={{ padding: "s16", gap: "s12" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Tag
            size="sm"
            appearance={status === "live" && !isPaused ? "success" : "gray"}
            label={isPaused ? copy.paused : statusLabels[status]}
          />
          <Text typography="body3" lx={{ color: "muted" }}>
            {copy.count(rows.length)}
          </Text>
        </Box>
        <SearchInput value={query} onChangeText={setQuery} placeholder={copy.search} />
        <Box lx={{ flexDirection: "row", gap: "s8" }}>
          <Button size="sm" appearance="gray" onPress={() => setIsPaused(paused => !paused)}>
            {isPaused ? copy.resume : copy.pause}
          </Button>
          {onExport ? (
            <Button size="sm" appearance="gray" onPress={onExport}>
              {copy.exportLogs}
            </Button>
          ) : null}
        </Box>
      </Box>
      <FlatList
        data={rows}
        keyExtractor={keyOf}
        renderItem={renderLog}
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={
          <Box lx={{ alignItems: "center", padding: "s16" }}>
            <Text typography="body2" lx={{ color: "muted" }}>
              {query ? copy.noMatch : copy.noLogs}
            </Text>
          </Box>
        }
      />
    </Box>
  );
}

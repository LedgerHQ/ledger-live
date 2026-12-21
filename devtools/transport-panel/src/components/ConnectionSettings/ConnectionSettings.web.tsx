import {
  Divider,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
  Tag,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import type { ConnectionStatus, MessageMap } from "@devtools/transport";
import { useTransportState } from "../../hooks";
import type { TransportPanelProps } from "../../types";

const LATEST_MESSAGES_COUNT = 5;

const APP_LABELS: Record<string, string> = {
  lld: "lld · Desktop",
  lwm: "lwm · Mobile",
};

const STATUS_APPEARANCE: Record<ConnectionStatus, "gray" | "warning" | "success" | "error"> = {
  idle: "gray",
  connecting: "warning",
  open: "success",
  closed: "gray",
  error: "error",
};

export function ConnectionSettings<M extends MessageMap>({
  transport,
  hubUrl,
  setHubUrl,
  role,
  target,
  setTarget,
  devices,
}: Readonly<TransportPanelProps<M>>) {
  const { status, history } = useTransportState(transport);
  const items = (devices ?? []).map(({ id, name }) => ({
    value: id,
    label: APP_LABELS[name] ?? name,
  }));
  const latestMessages = history.slice(-LATEST_MESSAGES_COUNT).sort((a, b) => b.seq - a.seq);

  return (
    <div className="flex flex-col gap-16 p-16">
      <div className="flex items-center justify-between">
        <span className="body-2-semi-bold text-base">Connection</span>
        <Tag label={status} appearance={STATUS_APPEARANCE[status]} size="sm" />
      </div>
      <TextInput label="Relay URL" value={hubUrl} onChange={e => setHubUrl(e.target.value)} />
      {role === "tool" && (
        <Select
          items={items}
          value={target ?? ""}
          onValueChange={value => setTarget?.(value ?? "")}
        >
          <SelectTrigger label="Target app" />
          <SelectContent>
            <SelectList
              renderItem={item => (
                <SelectItem key={item.value} value={item.value}>
                  <SelectItemText>{item.label}</SelectItemText>
                </SelectItem>
              )}
            />
          </SelectContent>
        </Select>
      )}
      <ListItem>
        <ListItemLeading>
          <ListItemContent>
            <ListItemTitle>Role</ListItemTitle>
          </ListItemContent>
        </ListItemLeading>
        <ListItemTrailing>
          <span className="body-3 text-muted">{role}</span>
        </ListItemTrailing>
      </ListItem>
      <Divider />
      <div className="flex flex-col gap-4">
        <span className="body-3 text-muted">Latest messages</span>
        {latestMessages.length === 0 ? (
          <span className="body-4 text-muted">No messages yet</span>
        ) : (
          <ul className="flex flex-col gap-4">
            {latestMessages.map(envelope => (
              <li key={envelope.id} className="body-4 font-mono text-base truncate">
                {`#${envelope.seq} ${String(envelope.kind)} ${JSON.stringify(envelope.payload)}`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

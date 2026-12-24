import {
  Divider,
  IconButton,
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
import { Refresh } from "@ledgerhq/lumen-ui-react/symbols";
import type { MessageMap } from "@devtools/transport";
import { useTransportState } from "../../hooks";
import type { TransportPanelProps } from "../../types";
import { APP_LABELS } from "../../utils/appLabels";
import { STATUS_APPEARANCE } from "../../utils/statusAppearance";

const LATEST_MESSAGES_COUNT = 5;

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
  const recentMessages = history.slice(-LATEST_MESSAGES_COUNT);
  const latestMessages = recentMessages.map((_, index, all) => all[all.length - 1 - index]);

  return (
    <div className="flex w-400 max-w-full min-w-0 flex-col gap-16 p-16">
      <div className="flex items-center justify-between gap-8">
        <span className="body-2-semi-bold text-base">Connection</span>
        <div className="flex items-center gap-8">
          <Tag label={status} appearance={STATUS_APPEARANCE[status]} size="sm" />
          <IconButton
            appearance="transparent"
            size="xs"
            icon={Refresh}
            aria-label="Reconnect"
            title="Reconnect"
            onClick={() => transport.setUrl(transport.getState().url)}
          />
        </div>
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
      <div className="flex min-w-0 flex-col gap-4">
        <span className="body-3 text-muted">Latest messages</span>
        {latestMessages.length === 0 ? (
          <span className="body-4 text-muted">No messages yet</span>
        ) : (
          <ul className="flex min-w-0 flex-col gap-4">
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

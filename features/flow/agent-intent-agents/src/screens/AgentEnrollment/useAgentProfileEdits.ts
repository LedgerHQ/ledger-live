import { useCallback, useState } from "react";
import {
  AGENT_PROFILE_DESCRIPTION_MAX_LENGTH,
  AGENT_PROFILE_NAME_MAX_LENGTH,
  AgentProfileInputSchema,
} from "@domain/entity-agent-intent";
import type { AgentProfileEdits, AgentProfileField, AgentProfileSheet } from "./types";

const FIELD_RULES = {
  name: { schema: AgentProfileInputSchema.shape.name, maxLength: AGENT_PROFILE_NAME_MAX_LENGTH },
  description: {
    schema: AgentProfileInputSchema.shape.description,
    maxLength: AGENT_PROFILE_DESCRIPTION_MAX_LENGTH,
  },
} as const;

type Draft = Readonly<{ field: AgentProfileField; text: string }>;

export function useAgentProfileEdits() {
  const [edits, setEdits] = useState<AgentProfileEdits>({});
  const [draft, setDraft] = useState<Draft>();

  const startEdit = (field: AgentProfileField, current: string) =>
    setDraft({ field, text: current });

  const sheet = ((): AgentProfileSheet | undefined => {
    if (!draft) return undefined;
    const { schema, maxLength } = FIELD_RULES[draft.field];
    const parsed = schema.safeParse(draft.text);
    return {
      field: draft.field,
      text: draft.text,
      maxLength,
      canSave: parsed.success,
      onChangeText: text => setDraft({ field: draft.field, text }),
      onSave: () => {
        if (!parsed.success) return;
        setEdits(current => ({ ...current, [draft.field]: parsed.data }));
        setDraft(undefined);
      },
      onCancel: () => setDraft(undefined),
    };
  })();

  const adoptDeviceName = useCallback(
    (name: string) => setEdits(current => ({ ...current, name })),
    [],
  );

  return { edits, sheet, startEdit, adoptDeviceName };
}

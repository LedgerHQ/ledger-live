import { useCallback, useRef, useState } from "react";
import {
  AGENT_PROFILE_DESCRIPTION_MAX_LENGTH,
  AGENT_PROFILE_NAME_MAX_LENGTH,
  AgentProfileInputSchema,
} from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";
import type {
  AgentImagePicker,
  AgentProfileEdits,
  AgentProfileField,
  AgentProfileSheet,
} from "./types";

const FIELD_RULES = {
  name: { schema: AgentProfileInputSchema.shape.name, maxLength: AGENT_PROFILE_NAME_MAX_LENGTH },
  description: {
    schema: AgentProfileInputSchema.shape.description,
    maxLength: AGENT_PROFILE_DESCRIPTION_MAX_LENGTH,
  },
} as const;

/** `shown` lists the images shown on this screen; the last is on show. */
type ImageDraft = Readonly<{ shown: readonly AgentAvatar[]; pickAnother: AgentImagePicker }>;

/** `opened` is the text the sheet opened with: saving it unchanged records no edit. */
type Draft = Readonly<{
  field: AgentProfileField;
  text: string;
  opened: string;
  image?: ImageDraft;
}>;

const isSameAvatar = (a: AgentAvatar, b: AgentAvatar) =>
  a.shape === b.shape && a.palette === b.palette;

export function useAgentProfileEdits() {
  const [edits, setEdits] = useState<AgentProfileEdits>({});
  const [avatar, setAvatar] = useState<AgentAvatar>();
  const [draft, setDraftState] = useState<Draft>();
  // Save reads the latest draft, also when a generate or a keystroke is still to render.
  const latestDraft = useRef<Draft | undefined>(undefined);
  const shownHistory = useRef<readonly AgentAvatar[]>([]);
  const setDraft = (next: Draft | undefined) => {
    latestDraft.current = next;
    setDraftState(next);
  };

  const startEdit = (
    field: AgentProfileField,
    current: string,
    image?: Readonly<{ avatar: AgentAvatar; pickAnother: AgentImagePicker }>,
  ) => {
    const shown = image && [
      ...shownHistory.current.filter(seen => !isSameAvatar(seen, image.avatar)),
      image.avatar,
    ];
    setDraft({
      field,
      text: current,
      opened: current,
      ...(image && shown && { image: { shown, pickAnother: image.pickAnother } }),
    });
  };

  const closeDraft = () => {
    const shown = latestDraft.current?.image?.shown;
    if (shown) shownHistory.current = shown;
    setDraft(undefined);
  };

  const sheet = ((): AgentProfileSheet | undefined => {
    if (!draft) return undefined;
    const { schema, maxLength } = FIELD_RULES[draft.field];
    const shownAvatar = draft.image?.shown.at(-1);
    return {
      field: draft.field,
      text: draft.text,
      maxLength,
      canSave: schema.safeParse(draft.text).success,
      ...(shownAvatar && {
        image: {
          avatar: shownAvatar,
          onGenerate: () => {
            const current = latestDraft.current;
            const image = current?.image;
            const latestShown = image?.shown.at(-1);
            if (!current || !image || !latestShown) return;
            const next = image.pickAnother(image.shown, latestShown);
            setDraft({ ...current, image: { ...image, shown: [...image.shown, next] } });
          },
        },
      }),
      onChangeText: text => {
        const current = latestDraft.current;
        if (current) setDraft({ ...current, text });
      },
      onSave: () => {
        const current = latestDraft.current;
        if (!current) return;
        const parsed = FIELD_RULES[current.field].schema.safeParse(current.text);
        if (!parsed.success) return;
        if (current.text !== current.opened) {
          setEdits(previous => ({ ...previous, [current.field]: parsed.data }));
        }
        const kept = current.image?.shown.at(-1);
        if (kept) setAvatar(kept);
        closeDraft();
      },
      onCancel: closeDraft,
    };
  })();

  const adoptDeviceName = useCallback(
    (name: string) => setEdits(current => ({ ...current, name })),
    [],
  );

  return { edits, avatar, sheet, startEdit, adoptDeviceName };
}

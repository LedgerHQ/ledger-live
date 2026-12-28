import { useCallback, useMemo, useState } from "react";
import cloneDeep from "lodash/cloneDeep";
import setAtPath from "lodash/set";
import { LiveAppManifest, LiveAppManifestSchema } from "@ledgerhq/live-common/platform/types";
import { useCategories } from "@ledgerhq/live-common/wallet-api/react/useCategories";
import { useManifests } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { DEFAULT_FORM } from "./utils/defaultValues";
import { buildDappFields, buildFields, buildNetworks } from "./utils/buildFormFields";
import type {
  ChoiceFormField,
  CreateLocalManifestProps,
  CreateLocalManifestViewProps,
  ListFormField,
  TextFormField,
} from "./types";

// cloneDeep makes the object mutable at runtime, but TypeScript still sees it as readonly
const createInitialForm = (): LiveAppManifest =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  cloneDeep(DEFAULT_FORM) as unknown as LiveAppManifest;

const updateAtPath = (form: LiveAppManifest, path: string, value: unknown): LiveAppManifest =>
  setAtPath(cloneDeep(form), path, value);

export default function useCreateLocalManifestViewModel({
  trigger,
  isOpen: controlledIsOpen,
  onClose: onCloseDialog,
}: CreateLocalManifestProps): CreateLocalManifestViewProps {
  const [localIsOpen, setLocalIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? localIsOpen;
  const { addLocalManifest } = useLocalLiveAppContext();
  const completeManifests = useManifests({ visibility: ["complete"] });
  const { categories } = useCategories(completeManifests);

  const [form, setForm] = useState<LiveAppManifest>(createInitialForm);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const isDapp = form.dapp !== undefined;
  const canSubmit = useMemo(() => LiveAppManifestSchema.safeParse(form).success, [form]);
  const categoryOptions = useMemo(
    () => categories.filter(category => category !== "all"),
    [categories],
  );

  const fields = useMemo(
    () => buildFields(form, categoryOptions, drafts),
    [form, categoryOptions, drafts],
  );
  const dappFields = useMemo(() => buildDappFields(form), [form]);
  const networks = useMemo(() => buildNetworks(form), [form]);

  const onClose = useCallback(() => {
    setLocalIsOpen(false);
    onCloseDialog?.();
    setForm(createInitialForm());
    setDrafts({});
  }, [onCloseDialog]);

  const onOpen = useCallback(() => setLocalIsOpen(true), []);

  const onSubmit = useCallback(() => {
    if (!LiveAppManifestSchema.safeParse(form).success) return;
    addLocalManifest(form);
    onClose();
  }, [addLocalManifest, form, onClose]);

  const onToggleDapp = useCallback(() => {
    setForm(prev => {
      if (prev.dapp) {
        const { dapp: _removed, ...rest } = prev;
        return rest;
      }
      return updateAtPath(prev, "dapp", cloneDeep(DEFAULT_FORM.dapp));
    });
  }, []);

  const onAddNetwork = useCallback(() => {
    setForm(prev => {
      if (!prev.dapp) return prev;
      return updateAtPath(prev, "dapp.networks", [
        ...prev.dapp.networks,
        cloneDeep(DEFAULT_FORM.dapp.networks[0]),
      ]);
    });
  }, []);

  const onRemoveNetwork = useCallback(() => {
    setForm(prev => {
      if (!prev.dapp) return prev;
      return updateAtPath(prev, "dapp.networks", prev.dapp.networks.slice(0, -1));
    });
  }, []);

  const onTextChange = useCallback((field: TextFormField, rawValue: string) => {
    if (field.valueType === "number") {
      if (isNaN(Number(rawValue))) return;
      setForm(prev => updateAtPath(prev, field.path, Number(rawValue)));
      return;
    }
    setForm(prev => updateAtPath(prev, field.path, rawValue));
  }, []);

  const onSwitchChange = useCallback((path: string, value: boolean) => {
    setForm(prev => updateAtPath(prev, path, value));
  }, []);

  const onChoiceToggle = useCallback((field: ChoiceFormField, option: string) => {
    if (!field.multiple) {
      setForm(prev => updateAtPath(prev, field.path, option));
      return;
    }
    const selected = field.selected.includes(option)
      ? field.selected.filter(item => item !== option)
      : [...field.selected, option];
    setForm(prev => updateAtPath(prev, field.path, selected));
  }, []);

  const onListDraftChange = useCallback((path: string, draft: string) => {
    setDrafts(prev => ({ ...prev, [path]: draft }));
  }, []);

  const onListAdd = useCallback((field: ListFormField, item: string) => {
    const trimmed = item.trim();
    if (trimmed === "" || field.values.includes(trimmed)) return;
    setForm(prev => updateAtPath(prev, field.path, [...field.values, trimmed]));
    setDrafts(prev => ({ ...prev, [field.path]: "" }));
  }, []);

  const onListRemove = useCallback((field: ListFormField, item: string) => {
    setForm(prev =>
      updateAtPath(
        prev,
        field.path,
        field.values.filter(value => value !== item),
      ),
    );
  }, []);

  return {
    trigger,
    isOpen,
    onOpen,
    isDapp,
    fields,
    dappFields,
    networks,
    canSubmit,
    canRemoveNetwork: (form.dapp?.networks.length ?? 0) > 1,
    onClose,
    onSubmit,
    onToggleDapp,
    onAddNetwork,
    onRemoveNetwork,
    onTextChange,
    onSwitchChange,
    onChoiceToggle,
    onListDraftChange,
    onListAdd,
    onListRemove,
  };
}

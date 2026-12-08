import type { HelpSlots } from "../../types";
import type { HelpGroupViewModel } from "../../useHelpViewModel";

export type HelpGroupProps = Readonly<{ group: HelpGroupViewModel; slots: HelpSlots }>;

import agentIntentHandlers from "./agentIntent/handler";
import cardHandlers from "./card/handler";
import cmcHandlers from "./cmc/handler";
import dadaHandlers from "./dada/handler";
import statusHandlers from "./status/handler";

const handlers = [
  ...agentIntentHandlers,
  ...dadaHandlers,
  ...statusHandlers,
  ...cmcHandlers,
  ...cardHandlers,
];

export default handlers;

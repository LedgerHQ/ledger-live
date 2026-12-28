import dadaHandlers from "./dada/handler";
import statusHandlers from "./status/handler";
import cmcHandlers from "./cmc/handler";
import cardHandlers from "./card/handler";
import marketAssetNewsHandlers from "./marketAssetNews/handler";

const handlers = [
  ...dadaHandlers,
  ...statusHandlers,
  ...cmcHandlers,
  ...cardHandlers,
  ...marketAssetNewsHandlers,
];

export default handlers;

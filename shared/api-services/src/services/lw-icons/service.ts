import type { ApiServiceDescriptor } from "../../compose";
import { lwIconsApi, lwIconsApiExtra, type LwIconsApi } from "./api";
import type { LwIconsApiExtra } from "./types";

export function lwIconsService(own: () => LwIconsApiExtra): ApiServiceDescriptor<LwIconsApi> {
  return {
    api: lwIconsApi,
    buildExtra: () => lwIconsApiExtra(own()),
  };
}

export const experimentalFlagsKey = "experimentalFlags";

export const readExperimentalFlags = (): Record<string, unknown> => {
  const maybeData = window.localStorage.getItem(experimentalFlagsKey);
  if (!maybeData) return {};
  const flags = JSON.parse(maybeData);
  return typeof flags === "object" && flags ? flags : {};
};

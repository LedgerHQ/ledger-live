const resolved = () => Promise.resolve(undefined);

module.exports = {
  impactAsync: resolved,
  notificationAsync: resolved,
  selectionAsync: resolved,
  ImpactFeedbackStyle: {
    Light: "light",
    Medium: "medium",
    Heavy: "heavy",
    Soft: "soft",
    Rigid: "rigid",
  },
  NotificationFeedbackType: { Success: "success", Warning: "warning", Error: "error" },
};

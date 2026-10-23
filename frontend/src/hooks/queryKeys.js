export const queryKeys = {
  health: ["health"],
  settings: ["settings"],
  profile: ["profile"],
  languages: ["languages"],
  stats: (days) => ["dashboard", "stats", days],
  recent: ["dashboard", "recent"],
  activity: ["dashboard", "activity"],
  history: (params) => ["history", "list", params],
  document: (id) => ["history", "doc", id],
};

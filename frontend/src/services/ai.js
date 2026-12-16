import { api, unwrap } from "./api";

export const aiService = {
  humanize: (body) => unwrap(api.post("/humanize", body)),
  paraphrase: (body) => unwrap(api.post("/paraphrase", body)),
  summarize: (body) => unwrap(api.post("/summarize", body)),
};

export const citationService = {
  search: (q, rows = 8) => unwrap(api.get("/citation/search", { params: { q, rows } })),
  lookupDoi: (doi) => unwrap(api.get(`/citation/doi/${encodeURIComponent(doi)}`)),
  format: (body) => unwrap(api.post("/citation/format", body)),
};

export const referenceService = {
  search: (body) => unwrap(api.post("/references/search", body)),
};

export const historyService = {
  list: (params) => unwrap(api.get("/history", { params })),
  get: (id) => unwrap(api.get(`/history/${id}`)),
  update: (id, body) => unwrap(api.patch(`/history/${id}`, body)),
  remove: (id) => unwrap(api.delete(`/history/${id}`)),
  clear: () => unwrap(api.delete("/history")),
};

export const dashboardService = {
  stats: (days = 14) => unwrap(api.get("/dashboard/stats", { params: { days } })),
  recent: (limit = 6) => unwrap(api.get("/dashboard/recent", { params: { limit } })),
  activity: (limit = 8) => unwrap(api.get("/dashboard/activity", { params: { limit } })),
};

export const healthService = {
  health: () => unwrap(api.get("/health")),
};

export const settingsService = {
  get: () => unwrap(api.get("/settings")),
  save: (body) => unwrap(api.put("/settings", body)),
  getProfile: () => unwrap(api.get("/profile")),
  saveProfile: (body) => unwrap(api.put("/profile", body)),
};

export const fileService = {
  extract: (file) => {
    const form = new FormData();
    form.append("file", file);
    return unwrap(api.post("/files/extract", form, { headers: { "Content-Type": "multipart/form-data" } }));
  },
  async export({ content, title, format }) {
    const res = await api.post("/export", { content, title, format }, { responseType: "blob" });
    const disposition = res.headers["content-disposition"] || "";
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    const filename = match ? decodeURIComponent(match[1]) : `${title}.${format}`;
    const url = URL.createObjectURL(res.data);
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return filename;
  },
};

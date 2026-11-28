const api = {
  defaults: { adapter: null },
  async request(config) {
    const resolved = typeof config === "string" ? { url: config, method: "get" } : config;
    if (this.defaults.adapter) {
      const normalized = {
        ...resolved,
        method: (resolved.method || "get").toLowerCase(),
        data: typeof resolved.data === "string" ? resolved.data : resolved.data ? JSON.stringify(resolved.data) : undefined,
      };
      return this.defaults.adapter(normalized);
    }
    throw new Error("A backend API is not configured. This application uses browser-local storage.");
  },
  get(url, config = {}) { return this.request({ ...config, url, method: "get" }); },
  post(url, data, config = {}) { return this.request({ ...config, url, data, method: "post" }); },
  patch(url, data, config = {}) { return this.request({ ...config, url, data, method: "patch" }); },
  delete(url, config = {}) { return this.request({ ...config, url, method: "delete" }); },
};

export default api;

import axios from "axios";

/**
 * Shared Axios instance. Every backend error arrives as
 *   { error: { code, message, details, request_id } }
 * and is normalised into an ApiError so UI code handles one shape.
 */
export class ApiError extends Error {
  constructor(message, { code = "unknown", status = 0, details = null, requestId = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  timeout: 1_800_000, // NVIDIA NIM API generation, grammar checking, and scoring are sequential
  headers: { "Content-Type": "application/json" },
});

async function readBlobError(data) {
  try {
    return JSON.parse(await data.text());
  } catch {
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (axios.isCancel(err)) throw err;
    const res = err.response;
    if (!res) {
      throw new ApiError(
        err.code === "ECONNABORTED"
          ? "The request took too long. Try a shorter text."
          : "Can't reach the HumanWrite server. Check that the backend is running on port 8000.",
        { code: "network_error" },
      );
    }
    const body = res.data instanceof Blob ? await readBlobError(res.data) : res.data;
    const e = body?.error;
    throw new ApiError(e?.message || `Request failed (HTTP ${res.status})`, {
      code: e?.code || "http_error",
      status: res.status,
      details: e?.details,
      requestId: e?.request_id || res.headers?.["x-request-id"],
    });
  },
);

export const unwrap = (promise) => promise.then((r) => r.data);

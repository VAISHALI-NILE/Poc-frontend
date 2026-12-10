import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "../config";

/** Error with a stable `code` the UI can turn into a helpful message. */
export class ApiRequestError extends Error {
  constructor(message, { code = "UNKNOWN", status = 0 } = {}) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
  }
}

/**
 * GET a JSON endpoint of the Resource Search API.
 * Accepts an AbortSignal so superseded searches can be cancelled.
 */
export async function getJson(path, params = {}, { signal, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const url = new URL(API_BASE_URL + path);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", onAbort);

  let response;
  try {
    response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
  } catch (error) {
    if (signal?.aborted) throw error; // Cancelled by the caller: not a user-facing error.
    if (controller.signal.aborted) {
      throw new ApiRequestError("The server took too long to respond.", { code: "TIMEOUT" });
    }
    throw new ApiRequestError("Could not reach the search server.", { code: "NETWORK" });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }

  let body = null;
  const text = await response.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { error: text };
  }

  if (!response.ok) {
    // The original API answered 404 for "no papers"; treat that as empty, not broken.
    if (response.status === 404 && /no papers/i.test(body?.error || "")) return { papers: [] };
    throw new ApiRequestError(
      (typeof body?.error === "string" && body.error) || `Request failed (${response.status}).`,
      { code: body?.code || `HTTP_${response.status}`, status: response.status }
    );
  }
  return body || {};
}

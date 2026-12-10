const DEFAULT_API_BASE_URL = "https://poc-backend-waps.onrender.com";

/** Base URL of the Resource Search API. Override with REACT_APP_API_BASE_URL. */
export const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
  /\/+$/,
  ""
);

export const MAX_QUERY_LENGTH = 200;

// Free hosting can take up to a minute to wake up; give it room.
export const REQUEST_TIMEOUT_MS = 75000;

/** Turn an API error code into a title + guidance a person can act on. */
export function describeError(error, sourceLabel = "this source") {
  const code = error?.code || "UNKNOWN";
  switch (code) {
    case "SOURCE_NOT_CONFIGURED":
      return {
        title: `${sourceLabel} isn't connected`,
        detail: "The server is missing the API credentials for this source. Other sources still work.",
        retryable: false,
      };
    case "UPSTREAM_QUOTA":
    case "RATE_LIMITED":
      return {
        title: "Search limit reached",
        detail: "The provider's request limit has been reached. Please try again a little later.",
        retryable: true,
      };
    case "NETWORK":
      return {
        title: "Can't reach the search server",
        detail: "Check your connection. The server may also be starting up after being idle.",
        retryable: true,
      };
    case "TIMEOUT":
    case "UPSTREAM_TIMEOUT":
      return {
        title: "This is taking too long",
        detail: "The request timed out. Trying again usually works.",
        retryable: true,
      };
    case "INVALID_QUERY":
    case "INVALID_PARAMETER":
      return { title: "Check your search", detail: error.message, retryable: false };
    default:
      return {
        title: `Couldn't load ${sourceLabel.toLowerCase()}`,
        detail: error?.message || "Something went wrong. Please try again.",
        retryable: true,
      };
  }
}

/** Minimal fetch mock: `handler(url)` returns { status, body }. */
export function mockFetch(handler) {
  const calls = [];
  global.fetch = jest.fn(async (input) => {
    const url = new URL(String(input));
    calls.push(url);
    const { status = 200, body = {} } = (await handler(url)) || {};
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => JSON.stringify(body),
    };
  });
  return calls;
}

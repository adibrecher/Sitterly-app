/** Gives up after 10 seconds, so that a database that does not answer ends in a message and not in endless waiting. */
export const fetchWithLimit: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(10_000);
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
};

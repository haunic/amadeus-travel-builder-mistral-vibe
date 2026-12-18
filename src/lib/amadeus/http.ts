export class AmadeusApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "AmadeusApiError";
    this.status = status;
  }
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

export async function expectJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 429) {
      throw new AmadeusApiError("Amadeus rate limit reached. Please try again shortly.", 429);
    }
    throw new AmadeusApiError(`Amadeus request failed with status ${response.status}.`, 502);
  }
  return response.json() as Promise<T>;
}

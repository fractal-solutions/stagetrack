import { cloneSeed, SEED, type StoreLike } from "./stagetrack";

const STORE_ENDPOINT = "/api/store";
const RESET_ENDPOINT = "/api/store/reset";

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || `Request failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function loadStore(): Promise<StoreLike> {
  try {
    return await parseJson<StoreLike>(await fetch(STORE_ENDPOINT));
  } catch {
    return cloneSeed(SEED);
  }
}

export async function saveStore(store: StoreLike): Promise<StoreLike> {
  return parseJson<StoreLike>(
    await fetch(STORE_ENDPOINT, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(store),
    }),
  );
}

export async function resetStore(): Promise<StoreLike> {
  return parseJson<StoreLike>(
    await fetch(RESET_ENDPOINT, {
      method: "POST",
    }),
  );
}


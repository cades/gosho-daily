/** POSTs JSON from the browser; null when the server refuses or is unreachable. */
export async function postJson<T>(path: string, body: unknown = {}): Promise<T | null> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  return response?.ok ? ((await response.json().catch(() => null)) as T | null) : null;
}
